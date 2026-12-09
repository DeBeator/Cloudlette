import { NextResponse } from "next/server";
import {
  backendFetch,
  clearAuthCookies,
  extractBackendError,
  logResponseKeyNames,
  safeParseJson,
  setAuthCookies,
  unwrapEnvelope,
} from "@/lib/api/backend";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// ASSUMED: GET /api/Payment/verify/{reference} returns status/paymentStatus/isPaid/paid plus optional orderId and amount.
function normalizeVerifyStatus(payload: unknown): "success" | "pending" | "failed" {
  const unwrapped = unwrapEnvelope<unknown>(payload);
  if (!isRecord(unwrapped)) return "failed";

  if (unwrapped.isPaid === true || unwrapped.paid === true || unwrapped.verified === true) {
    return "success";
  }

  const rawStatus =
    (typeof unwrapped.status === "string" && unwrapped.status) ||
    (typeof unwrapped.paymentStatus === "string" && unwrapped.paymentStatus) ||
    "";
  const lower = rawStatus.toLowerCase();

  if (lower.includes("success") || lower === "paid" || lower === "completed") {
    return "success";
  }
  if (lower.includes("pend") || lower.includes("process") || lower.includes("init")) {
    return "pending";
  }
  if (!rawStatus) {
    logResponseKeyNames("Payment/verify", payload);
    return "pending";
  }
  return "failed";
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ reference: string }> }
) {
  try {
    const { reference } = await context.params;
    const { response, refreshedTokens, shouldClearCookies } = await backendFetch(
      `/api/Payment/verify/${encodeURIComponent(reference)}`,
      { method: "GET" }
    );

    const data = await safeParseJson(response);
    const isEnvelopeFailure =
      isRecord(data) && "success" in data && data.success === false;

    if (!response.ok || isEnvelopeFailure) {
      const res = NextResponse.json(
        {
          status: "failed",
          error: extractBackendError(data, response.status),
        },
        { status: response.status >= 400 ? response.status : 400 }
      );
      if (shouldClearCookies) clearAuthCookies(res);
      return res;
    }

    const status = normalizeVerifyStatus(data);
    const unwrapped = unwrapEnvelope<unknown>(data);
    const res = NextResponse.json(
      {
        status,
        reference,
        orderId:
          isRecord(unwrapped) && typeof unwrapped.orderId === "string"
            ? unwrapped.orderId
            : null,
        amount:
          isRecord(unwrapped) && typeof unwrapped.amount === "number"
            ? unwrapped.amount
            : null,
        message:
          isRecord(data) && typeof data.message === "string" ? data.message : null,
      },
      { status: 200 }
    );
    if (refreshedTokens?.accessToken) {
      setAuthCookies(res, {
        accessToken: refreshedTokens.accessToken,
        refreshToken: refreshedTokens.refreshToken,
      });
    }
    return res;
  } catch {
    return NextResponse.json(
      { status: "failed", error: "Unable to verify payment" },
      { status: 503 }
    );
  }
}
