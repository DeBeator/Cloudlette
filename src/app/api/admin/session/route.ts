import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/admin-auth";
import { setAuthCookies } from "@/lib/api/backend";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) {
    return NextResponse.json({ isAdmin: false }, { status: 403 });
  }

  const res = NextResponse.json({ isAdmin: true }, { status: 200 });
  if (auth.refreshedTokens?.accessToken) {
    setAuthCookies(res, {
      accessToken: auth.refreshedTokens.accessToken,
      refreshToken: auth.refreshedTokens.refreshToken,
    });
  }
  return res;
}
