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
import {
  normalizeNigerianPhone,
  validateEmail,
  validateName,
  validatePassword,
} from "@/lib/validation";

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
  const nameRes = validateName(body.fullName, "Full name");
  if (!nameRes.ok) fieldErrors.fullName = nameRes.error;

  const emailRes = validateEmail(body.email);
  if (!emailRes.ok) fieldErrors.email = emailRes.error;

  const phoneRes = normalizeNigerianPhone(body.phone);
  if (!phoneRes.ok) fieldErrors.phone = phoneRes.error;

  const passwordRes = validatePassword(body.password);
  if (!passwordRes.ok) fieldErrors.password = passwordRes.error;

  const confirmPassword =
    typeof body.confirmPassword === "string" ? body.confirmPassword : "";
  if (!confirmPassword || (passwordRes.ok && confirmPassword !== passwordRes.value)) {
    fieldErrors.confirmPassword = "Passwords do not match.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return NextResponse.json(
      { error: Object.values(fieldErrors)[0], fieldErrors },
      { status: 400 }
    );
  }

  const trimmedName = nameRes.ok ? nameRes.value : "";
  const nameParts = trimmedName.split(/\s+/).filter(Boolean);
  const firstName = nameParts[0] || trimmedName;
  const lastName = nameParts.length > 1 ? nameParts.slice(1).join(" ") : firstName;
  const normalizedEmail = emailRes.ok ? emailRes.value : "";
  const normalizedPhone = phoneRes.ok ? phoneRes.value : "";
  const validPassword = passwordRes.ok ? passwordRes.value : "";

  try {
    const { response: registerRes } = await backendFetch("/api/Auth/register", {
      method: "POST",
      skipAuth: true,
      body: JSON.stringify({
        firstName,
        lastName,
        email: normalizedEmail,
        phoneNumber: normalizedPhone,
        password: validPassword,
        confirmPassword,
      }),
    });

    const registerData = await safeParseJson(registerRes);
    const isRegisterFailure =
      typeof registerData === "object" &&
      registerData !== null &&
      "success" in registerData &&
      (registerData as { success?: unknown }).success === false;

    if (!registerRes.ok || isRegisterFailure) {
      return NextResponse.json(
        { error: extractBackendError(registerData, registerRes.status) },
        { status: registerRes.status >= 400 ? registerRes.status : 400 }
      );
    }

    // Backend register returns no token — immediately log in server-side.
    const { response: loginRes } = await backendFetch("/api/Auth/login", {
      method: "POST",
      skipAuth: true,
      body: JSON.stringify({
        email: normalizedEmail,
        password: validPassword,
      }),
    });

    const loginData = await safeParseJson(loginRes);
    const isLoginFailure =
      typeof loginData === "object" &&
      loginData !== null &&
      "success" in loginData &&
      (loginData as { success?: unknown }).success === false;

    if (!loginRes.ok || isLoginFailure) {
      return NextResponse.json(
        {
          requiresLogin: true,
          email: normalizedEmail,
          message: "Your account was created. Please log in.",
        },
        { status: 200 }
      );
    }

    const tokens = extractTokens(loginData);
    if (!tokens.accessToken) {
      logResponseKeyNames("Auth/signup-auto-login", loginData);
      return NextResponse.json(
        {
          requiresLogin: true,
          email: normalizedEmail,
          message: "Your account was created. Please log in.",
        },
        { status: 200 }
      );
    }

    const user =
      mapBackendUser(loginData, {
        fullName: trimmedName,
        email: normalizedEmail,
        phone: normalizedPhone,
      }) ??
      (await fetchMeWithToken(tokens.accessToken, {
        fullName: trimmedName,
        email: normalizedEmail,
        phone: normalizedPhone,
      }));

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
