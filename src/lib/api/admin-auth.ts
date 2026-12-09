import { NextResponse } from "next/server";
import {
  backendFetch,
  clearAuthCookies,
  type ExtractedTokens,
} from "@/lib/api/backend";

export async function requireAdmin(): Promise<
  | { ok: true; refreshedTokens: ExtractedTokens | null }
  | { ok: false; response: NextResponse }
> {
  try {
    const { response, refreshedTokens, shouldClearCookies } = await backendFetch(
      "/api/Auth/admin-test",
      { method: "GET" }
    );

    if (response.status === 200) {
      return { ok: true, refreshedTokens };
    }

    const res = NextResponse.json(
      { error: "Forbidden: administrator access required" },
      { status: 403 }
    );
    if (shouldClearCookies) {
      clearAuthCookies(res);
    }
    return { ok: false, response: res };
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Unable to verify administrator session" },
        { status: 403 }
      ),
    };
  }
}
