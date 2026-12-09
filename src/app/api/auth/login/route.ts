import { NextResponse } from "next/server";
import {
  BackendConfigError,
  backendFetch,
  extractBackendError,
  extractTokens,
  logResponseKeyNames,
  readJsonBody,
  safeParseJson,
  setAuthCookies,
  verifyOrigin,
} from "@/lib/api/backend";
import { fetchMeWithToken, mapBackendUser } from "@/lib/api/auth-user";
import { validateEmail, validatePassword } from "@/lib/validation";

export async function POST(request: Request) {
  const originError = verifyOrigin(request);
  if (originError) return originError;

  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const body =
    typeof parsed.data === "object" && parsed.data !== null
      ? (parsed.data as Record<string, unknown>)
      : {};

  const fieldErrors: Record<string, string> = {};
  const emailRes = validateEmail(body.email);
  if (!emailRes.ok) fieldErrors.email = emailRes.error;

  const passwordRes = validatePassword(body.password);
  if (!passwordRes.ok) fieldErrors.password = passwordRes.error;

  if (Object.keys(fieldErrors).length > 0) {
    return NextResponse.json(
      { error: Object.values(fieldErrors)[0], fieldErrors },
      { status: 400 }
    );
  }

  const normalizedEmail = emailRes.ok ? emailRes.value : "";
  const validPassword = passwordRes.ok ? passwordRes.value : "";

  try {
    const { response: backendRes } = await backendFetch("/api/Auth/login", {
      method: "POST",
      skipAuth: true,
      body: JSON.stringify({ email: normalizedEmail, password: validPassword }),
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
        { error: "Unable to complete sign in right now. Please try again." },
        { status: 502 }
      );
    }

    const user =
      mapBackendUser(data, { email: normalizedEmail }) ??
      (await fetchMeWithToken(tokens.accessToken, { email: normalizedEmail }));

    const res = NextResponse.json({ user }, { status: 200 });
    setAuthCookies(res, {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    });
    return res;
  } catch (err: unknown) {
    if (err instanceof BackendConfigError) {
      return NextResponse.json(
        { error: "Service is temporarily unavailable. Please try again later." },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { error: "Unable to connect to authentication server" },
      { status: 503 }
    );
  }
}
