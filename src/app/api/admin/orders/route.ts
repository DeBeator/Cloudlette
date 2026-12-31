import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/admin-auth";
import {
  backendFetch,
  clearAuthCookies,
  extractBackendError,
  safeParseJson,
  setAuthCookies,
} from "@/lib/api/backend";
import { mapBackendOrderList } from "@/lib/api/orders";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { response, refreshedTokens, shouldClearCookies } = await backendFetch(
      "/api/Order/admin/all",
      { method: "GET", accessTokenOverride: auth.refreshedTokens?.accessToken }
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

    const orders = mapBackendOrderList(data);
    const res = NextResponse.json({ orders }, { status: 200 });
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
      { error: "Unable to load orders" },
      { status: 503 }
    );
  }
}
