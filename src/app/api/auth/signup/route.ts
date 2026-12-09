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
    const { fullName, email, phone, password, confirmPassword } = body ?? {};

    if (!fullName || !email || !password) {
      return NextResponse.json(
        { error: "Full name, email, and password are required" },
        { status: 400 }
      );
    }

    const trimmedName = String(fullName).trim();
    const nameParts = trimmedName.split(/\s+/).filter(Boolean);
    const firstName = nameParts[0] || trimmedName;
    const lastName = nameParts.length > 1 ? nameParts.slice(1).join(" ") : firstName;

    const payload = {
      firstName,
      lastName,
      email: String(email).trim(),
      phoneNumber: String(phone ?? "").trim(),
      password: String(password),
      confirmPassword: String(confirmPassword ?? password),
    };

    try {
      const { response: backendRes } = await backendFetch("/api/Auth/register", {
        method: "POST",
        skipAuth: true,
        body: JSON.stringify(payload),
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
          { status: backendRes.status >= 400 ? backendRes.status : 400 }
        );
      }

      const tokens = extractTokens(data);
      if (!tokens.accessToken) {
        logResponseKeyNames("Auth/register", data);
        return NextResponse.json(
          {
            error:
              "Registration succeeded but the server did not return an authentication token.",
          },
          { status: 502 }
        );
      }

      const user =
        mapBackendUser(data, { fullName: trimmedName, email: payload.email, phone: payload.phoneNumber }) ??
        (await fetchMeWithToken(tokens.accessToken, {
          fullName: trimmedName,
          email: payload.email,
          phone: payload.phoneNumber,
        }));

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
