import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  backendFetch,
  clearAuthCookies,
  extractBackendError,
  safeParseJson,
  setAuthCookies,
} from "@/lib/api/backend";
import { mapBackendUser } from "@/lib/api/auth-user";

export async function GET() {
  const cookieStore = await cookies();
  const hasAccess = Boolean(cookieStore.get(ACCESS_TOKEN_COOKIE)?.value);
  const hasRefresh = Boolean(cookieStore.get(REFRESH_TOKEN_COOKIE)?.value);

  if (!hasAccess && !hasRefresh) {
    return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  }

  try {
    const { response: backendRes, refreshedTokens, shouldClearCookies } =
      await backendFetch("/api/Auth/me", { method: "GET" });

    const data = await safeParseJson(backendRes);
    const isEnvelopeFailure =
      typeof data === "object" &&
      data !== null &&
      "success" in data &&
      (data as { success?: unknown }).success === false;

    if (!backendRes.ok || isEnvelopeFailure) {
      const res = NextResponse.json(
        { error: extractBackendError(data, backendRes.status) || "Unauthenticated" },
        { status: 401 }
      );
      if (shouldClearCookies) {
        clearAuthCookies(res);
      }
      return res;
    }

    const user = mapBackendUser(data);
    if (!user) {
      return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
    }

    const res = NextResponse.json({ user }, { status: 200 });
    if (refreshedTokens?.accessToken) {
      setAuthCookies(res, {
        accessToken: refreshedTokens.accessToken,
        refreshToken: refreshedTokens.refreshToken,
      });
    }
    return res;
  } catch {
    return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  }
}
