import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/admin-auth";
import {
  backendFetch,
  clearAuthCookies,
  extractBackendError,
  readJsonBody,
  safeParseJson,
  setAuthCookies,
  verifyOrigin,
} from "@/lib/api/backend";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const originError = verifyOrigin(req);
  if (originError) return originError;

  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!id || id.length > 100) {
    return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
  }

  const bodyResult = await readJsonBody(req);
  if (!bodyResult.ok) return bodyResult.response;

  const raw = bodyResult.data as Record<string, unknown>;
  const statusStr = typeof raw.status === "string" ? raw.status.trim() : "";
  const STATUS_ENUM: Record<string, number> = {
    pending: 0,
    paid: 1,
    confirmed: 1,
    shipped: 2,
    dispatched: 2,
    delivered: 3,
    cancelled: 4,
  };
  const statusEnum =
    typeof raw.status === "number"
      ? raw.status
      : STATUS_ENUM[statusStr.toLowerCase()];

  if (statusEnum === undefined || !Number.isInteger(statusEnum) || statusEnum < 0 || statusEnum > 5) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  try {
    const { response, refreshedTokens, shouldClearCookies } = await backendFetch(
      `/api/Order/${encodeURIComponent(id)}/status`,
      {
        method: "PUT",
        body: JSON.stringify({ orderId: id, status: statusEnum }),
        accessTokenOverride: auth.refreshedTokens?.accessToken,
      }
    );

    const data = await safeParseJson(response);
    const isEnvelopeFailure =
      typeof data === "object" &&
      data !== null &&
      "success" in data &&
      (data as { success?: unknown }).success === false;

    if (!response.ok || isEnvelopeFailure) {
      const res = NextResponse.json(
        { error: extractBackendError(data, response.status) },
        { status: response.status >= 400 ? response.status : 400 }
      );
      if (shouldClearCookies) clearAuthCookies(res);
      return res;
    }

    const res = NextResponse.json({ success: true }, { status: 200 });
    const tokens = refreshedTokens ?? auth.refreshedTokens;
    if (tokens?.accessToken) {
      setAuthCookies(res, {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      });
    }
    return res;
  } catch {
    return NextResponse.json(
      { error: "Unable to update order status" },
      { status: 503 }
    );
  }
}
