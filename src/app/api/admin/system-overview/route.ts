import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/admin-auth";
import {
  backendFetch,
  clearAuthCookies,
  extractBackendError,
  safeParseJson,
  setAuthCookies,
  unwrapEnvelope,
} from "@/lib/api/backend";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { response, refreshedTokens, shouldClearCookies } = await backendFetch(
      "/api/Dashboard/system-overview",
      { method: "GET", accessTokenOverride: auth.refreshedTokens?.accessToken }
    );

    const raw = await safeParseJson(response);
    const isEnvelopeFailure =
      typeof raw === "object" &&
      raw !== null &&
      "success" in raw &&
      (raw as { success?: unknown }).success === false;

    if (!response.ok || isEnvelopeFailure) {
      const res = NextResponse.json(
        { error: extractBackendError(raw, response.status) },
        { status: response.status >= 400 ? response.status : 400 }
      );
      if (shouldClearCookies) clearAuthCookies(res);
      return res;
    }

    const data = unwrapEnvelope<Record<string, unknown>>(raw) || {};
    const res = NextResponse.json(
      {
        totalSales: Number(data.totalSales ?? 0),
        grossProfit: Number(data.grossProfit ?? 0),
        totalStock: Number(data.totalStock ?? 0),
        totalOrders: Number(data.totalOrders ?? 0),
        paidOrders: Number(data.paidOrders ?? 0),
        pendingOrders: Number(data.pendingOrders ?? 0),
      },
      { status: 200 }
    );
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
      { error: "Unable to load system overview" },
      { status: 503 }
    );
  }
}
