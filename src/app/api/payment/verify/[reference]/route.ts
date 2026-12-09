import { NextResponse } from "next/server";
import {
  BackendConfigError,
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

const PAID_STATUSES = new Set(["success", "paid", "completed"]);
const PENDING_STATUSES = new Set(["pending", "processing", "initialized", "ongoing"]);

// ASSUMED: GET /api/Payment/verify/{reference} returns status/paymentStatus or isPaid/paid boolean.
function normalizeVerifyResult(payload: unknown): {
  status: "success" | "pending" | "failed";
  rawStatus: string | null;
} {
  const unwrapped = unwrapEnvelope<unknown>(payload);
  if (!isRecord(unwrapped)) {
    logResponseKeyNames("Payment/verify", payload);
    return { status: "failed", rawStatus: null };
  }

  const rawStatus =
    (typeof unwrapped.status === "string" && unwrapped.status.trim()) ||
    (typeof unwrapped.paymentStatus === "string" && unwrapped.paymentStatus.trim()) ||
    null;

  if (unwrapped.isPaid === true || unwrapped.paid === true) {
    return { status: "success", rawStatus: rawStatus || "paid" };
  }

  if (!rawStatus) {
    logResponseKeyNames("Payment/verify", payload);
    return { status: "failed", rawStatus: null };
  }

  const lower = rawStatus.toLowerCase();
  if (PAID_STATUSES.has(lower)) {
    return { status: "success", rawStatus };
  }
  if (PENDING_STATUSES.has(lower)) {
    return { status: "pending", rawStatus };
  }

  // Abandoned, failed, reversed, cancelled, or unrecognized -> not paid
  if (
    !["abandoned", "failed", "reversed", "cancelled", "canceled"].includes(lower)
  ) {
    logResponseKeyNames("Payment/verify", payload);
  }
  return { status: "failed", rawStatus };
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
          rawStatus: null,
          error: extractBackendError(data, response.status),
        },
        { status: response.status >= 400 ? response.status : 400 }
      );
      if (shouldClearCookies) clearAuthCookies(res);
      return res;
    }

    const { status, rawStatus } = normalizeVerifyResult(data);
    const unwrapped = unwrapEnvelope<unknown>(data);
    const res = NextResponse.json(
      {
        status,
        rawStatus,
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
  } catch (err: unknown) {
    if (err instanceof BackendConfigError) {
      return NextResponse.json(
        { status: "failed", error: "Service is temporarily unavailable." },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { status: "failed", error: "Unable to verify payment" },
      { status: 503 }
    );
  }
}
