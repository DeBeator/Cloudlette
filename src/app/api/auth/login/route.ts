import { NextResponse } from "next/server";
import {
  backendFetch,
  extractBackendError,
  extractTokens,
  logResponseKeyNames,
  safeParseJson,
  setAuthCookies,
} from "@/lib/api/backend";
import { fetchMeWithToken, mapBackendUser } from "@/lib/api/auth-user";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password } = body ?? {};

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    const trimmedEmail = String(email).trim();

    try {
      const { response: backendRes } = await backendFetch("/api/Auth/login", {
        method: "POST",
        skipAuth: true,
        body: JSON.stringify({ email: trimmedEmail, password: String(password) }),
      });

      const data = await safeParseJson(backendRes);
      const isEnvelopeFailure =
        typeof data === "object" &&
        data !== null &&
        "success" in data &&
        (data as { success?: unknown }).success === false;

      if (!backendRes.ok || isEnvelopeFailure) {
        return NextResponse.json(
          { error: extractBackendError(data, backendRes.status) },
          { status: backendRes.status >= 400 ? backendRes.status : 401 }
        );
      }

      const tokens = extractTokens(data);
      if (!tokens.accessToken) {
        logResponseKeyNames("Auth/login", data);
        return NextResponse.json(
          {
            error:
              "Login succeeded but the server did not return an authentication token.",
          },
          { status: 502 }
        );
      }

      const user =
        mapBackendUser(data, { email: trimmedEmail }) ??
        (await fetchMeWithToken(tokens.accessToken, { email: trimmedEmail }));

      const res = NextResponse.json({ user }, { status: 200 });
      setAuthCookies(res, {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      });
      return res;
    } catch {
      return NextResponse.json(
        { error: "Unable to connect to authentication server" },
        { status: 503 }
      );
    }
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}
