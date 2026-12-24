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

    const apiKey = process.env.NEWSLETTER_API_KEY?.trim();
    if (apiKey) {
      const senderEmail =
        process.env.NEWSLETTER_SENDER_EMAIL?.trim() || "Hercloudlette@gmail.com";
      const senderName =
        process.env.NEWSLETTER_SENDER_NAME?.trim() || "Cloudlette";

      await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "api-key": apiKey,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          sender: { name: senderName, email: senderEmail },
          to: [{ email: normalizedEmail }],
          subject: "Welcome to Cloudlette 🤍",
          htmlContent: `<!doctype html>
<html>
<body style="margin:0;padding:24px;background:#FAF6F0;font-family:Georgia,serif;color:#2A211C;">
  <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border-radius:24px;padding:32px 24px;text-align:center;border:1px solid #EFE6DD;">
    <div style="font-size:28px;font-weight:700;color:#2A211C;">Cloudlette</div>
    <div style="font-size:11px;letter-spacing:0.2em;color:#6E6259;margin-top:6px;">BAGS · SHOES · TOPS · MORE</div>
    <hr style="border:none;border-top:1px solid #EFE6DD;margin:20px 0;"/>
    <h1 style="font-size:26px;font-weight:400;margin:16px 0 12px;color:#2A211C;">Welcome to Cloudlette</h1>
    <div style="font-family:sans-serif;font-size:15px;line-height:1.6;color:#4A3F38;">
      <p style="margin:0 0 14px;">Hello,</p>
      <p style="margin:0 0 14px;">We’re so happy to have you here!🤍</p>
      <p style="margin:0 0 14px;">Thank you for subscribing to Cloudlette. You’ll be among the first to hear about our latest arrivals, restocks, special offers and little updates from us.</p>
      <p style="margin:0 0 14px;">We look forward to keeping you in the loop.</p>
    </div>
    <div style="margin:24px 0;"><a href="https://cloudlette.com.ng/shop" style="display:inline-block;background:#2A211C;color:#FAF6F0;text-decoration:none;padding:14px 28px;border-radius:9999px;font-size:12px;font-weight:700;letter-spacing:0.12em;">EXPLORE THE STORE →</a></div>
    <hr style="border:none;border-top:1px solid #EFE6DD;margin:24px 0;"/>
    <div style="font-family:sans-serif;font-size:12px;color:#6E6259;">Nationwide Delivery · Secure Payments · Customer Support</div>
    <div style="font-size:16px;font-weight:700;margin-top:14px;color:#2A211C;">With love, Cloudlette Store</div>
    <div style="font-family:sans-serif;font-size:12px;color:#6E6259;margin-top:8px;">
      <a href="https://www.instagram.com/bycloudlette" style="color:#6E6259;text-decoration:none;">Instagram</a> ·
      <a href="https://www.tiktok.com/@bycloudlette" style="color:#6E6259;text-decoration:none;">TikTok</a> ·
      <a href="https://wa.me/message/23DKTWB4MIAEE1" style="color:#6E6259;text-decoration:none;">WhatsApp</a>
    </div>
  </div>
</body>
</html>`,
        }),
      }).catch(() => null);
    }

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
