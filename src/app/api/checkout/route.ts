import { NextResponse } from "next/server";
import {
  BackendConfigError,
  backendFetch,
  clearAuthCookies,
  extractBackendError,
  logResponseKeyNames,
  readJsonBody,
  safeParseJson,
  setAuthCookies,
  unwrapEnvelope,
  verifyOrigin,
} from "@/lib/api/backend";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// ASSUMED: Order checkout returns orderId/id at top-level or under data.
function extractOrderId(payload: unknown): string | null {
  const unwrapped = unwrapEnvelope<unknown>(payload);
  if (typeof unwrapped === "string" && unwrapped.trim()) return unwrapped;
  if (isRecord(unwrapped)) {
    for (const key of ["orderId", "id"]) {
      if (typeof unwrapped[key] === "string" && (unwrapped[key] as string).trim()) {
        return unwrapped[key] as string;
      }
    }
  }
  if (isRecord(payload)) {
    for (const key of ["orderId", "id"]) {
      if (typeof payload[key] === "string" && (payload[key] as string).trim()) {
        return payload[key] as string;
      }
    }
  }
  return null;
}

// ASSUMED: Payment/initialize returns authorizationUrl or authorization_url at top-level or under data.
function extractAuthorizationUrl(payload: unknown): string | null {
  const unwrapped = unwrapEnvelope<unknown>(payload);
  const candidates: Record<string, unknown>[] = [];
  if (isRecord(payload)) candidates.push(payload);
  if (isRecord(unwrapped)) {
    candidates.push(unwrapped);
    if (isRecord(unwrapped.data)) {
      candidates.push(unwrapped.data);
    }
  }
  for (const obj of candidates) {
    for (const key of ["authorizationUrl", "authorization_url", "paymentUrl", "checkoutUrl"]) {
      const val = obj[key];
      if (typeof val === "string" && val.trim().length > 0) {
        return val;
      }
    }
  }
  return null;
}

export async function POST(request: Request) {
  const originError = verifyOrigin(request);
  if (originError) return originError;

  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;

  try {
    const body = isRecord(parsed.data) ? parsed.data : {};
    const addressId = typeof body.addressId === "string" ? body.addressId.trim() : "";
    const shippingZoneId =
      typeof body.shippingZoneId === "string" ? body.shippingZoneId.trim() : "";
    const existingOrderId =
      typeof body.orderId === "string" ? body.orderId.trim() : "";
    const pointsToRedeem =
      typeof body.pointsToRedeem === "number" &&
      Number.isInteger(body.pointsToRedeem) &&
      body.pointsToRedeem > 0
        ? body.pointsToRedeem
        : 0;

    let orderId = existingOrderId;
    let checkoutTokens = null;

    if (!orderId) {
      if (!addressId || !shippingZoneId) {
        return NextResponse.json(
          { error: "Please select a shipping address and delivery zone." },
          { status: 400 }
        );
      }

      const checkoutRes = await backendFetch("/api/Order/checkout", {
        method: "POST",
        body: JSON.stringify({
          addressId,
          shippingZoneId,
          pointsToRedeem,
        }),
      });
      checkoutTokens = checkoutRes.refreshedTokens;
      const checkoutBody = await safeParseJson(checkoutRes.response);
      const isCheckoutFailure =
        isRecord(checkoutBody) &&
        "success" in checkoutBody &&
        checkoutBody.success === false;

      if (!checkoutRes.response.ok || isCheckoutFailure) {
        const res = NextResponse.json(
          { error: extractBackendError(checkoutBody, checkoutRes.response.status) },
          { status: checkoutRes.response.status >= 400 ? checkoutRes.response.status : 400 }
        );
        if (checkoutRes.shouldClearCookies) clearAuthCookies(res);
        return res;
      }

      const extractedId = extractOrderId(checkoutBody);
      if (!extractedId) {
        logResponseKeyNames("Order/checkout", checkoutBody);
        return NextResponse.json(
          { error: "Order was created but the server did not return an order ID." },
          { status: 502 }
        );
      }
      orderId = extractedId;
    }

    const payRes = await backendFetch("/api/Payment/initialize", {
      method: "POST",
      body: JSON.stringify({ orderId }),
    });
    const payBody = await safeParseJson(payRes.response);
    const isPayFailure =
      isRecord(payBody) && "success" in payBody && payBody.success === false;

    if (!payRes.response.ok || isPayFailure) {
      const res = NextResponse.json(
        {
          orderId,
          error: "Payment couldn't start. Your order is saved. Try again.",
        },
        { status: payRes.response.status >= 400 ? payRes.response.status : 502 }
      );
      if (payRes.shouldClearCookies) clearAuthCookies(res);
      return res;
    }

    const authorizationUrl = extractAuthorizationUrl(payBody);
    if (!authorizationUrl) {
      logResponseKeyNames("Payment/initialize", payBody);
      return NextResponse.json(
        {
          orderId,
          error: "Payment couldn't start. Your order is saved. Try again.",
        },
        { status: 502 }
      );
    }

    const unwrappedPay = unwrapEnvelope<Record<string, unknown>>(payBody);
    const res = NextResponse.json(
      {
        orderId,
        authorizationUrl,
        reference:
          (isRecord(unwrappedPay) &&
            (unwrappedPay.reference ?? unwrappedPay.transactionReference)) ||
          null,
        amount:
          isRecord(unwrappedPay) && typeof unwrappedPay.amount === "number"
            ? unwrappedPay.amount
            : null,
      },
      { status: 200 }
    );

    const tokens = payRes.refreshedTokens ?? checkoutTokens;
    if (tokens?.accessToken) {
      setAuthCookies(res, {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      });
    }
    return res;
  } catch (err: unknown) {
    if (err instanceof BackendConfigError) {
      return NextResponse.json(
        { error: "Service is temporarily unavailable. Please try again later." },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { error: "Unable to complete checkout right now" },
      { status: 503 }
    );
  }
}
