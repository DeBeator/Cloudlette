import { NextResponse } from "next/server";
import {
  logResponseKeyNames,
  readJsonBody,
  safeParseJson,
  verifyOrigin,
} from "@/lib/api/backend";
import { validateEmail } from "@/lib/validation";

export async function POST(request: Request) {
  const originError = verifyOrigin(request);
  if (originError) return originError;

  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const body =
    typeof parsed.data === "object" && parsed.data !== null
      ? (parsed.data as Record<string, unknown>)
      : {};

  // Honeypot check: silently succeed without calling Brevo
  if (typeof body.website === "string" && body.website.trim().length > 0) {
    return NextResponse.json({ message: "You're subscribed!" }, { status: 200 });
  }

  const emailRes = validateEmail(body.email);
  if (!emailRes.ok) {
    return NextResponse.json(
      { error: emailRes.error, fieldErrors: { email: emailRes.error } },
      { status: 400 }
    );
  }

  const apiKey = process.env.NEWSLETTER_API_KEY?.trim();
  const rawListId = process.env.NEWSLETTER_LIST_ID?.trim();
  const listId = rawListId ? Number(rawListId) : NaN;

  if (!apiKey || !rawListId || !Number.isInteger(listId) || listId <= 0) {
    return NextResponse.json(
      { error: "Signup isn't available right now." },
      { status: 503 }
    );
  }

  try {
    const brevoRes = await fetch("https://api.brevo.com/v3/contacts", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        email: emailRes.value,
        listIds: [listId],
        updateEnabled: true,
      }),
      cache: "no-store",
    });

    if (brevoRes.ok) {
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
          to: [{ email: emailRes.value }],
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

      return NextResponse.json(
        { message: "You're subscribed!" },
        { status: 200 }
      );
    }

    const data = await safeParseJson(brevoRes);
    const record =
      typeof data === "object" && data !== null
        ? (data as Record<string, unknown>)
        : null;
    const code = typeof record?.code === "string" ? record.code.toLowerCase() : "";
    const msg = typeof record?.message === "string" ? record.message.toLowerCase() : "";

    if (
      brevoRes.status === 400 &&
      (code === "duplicate_parameter" || msg.includes("already exist"))
    ) {
      return NextResponse.json(
        { message: "You're already on the list." },
        { status: 200 }
      );
    }

    console.error(`[Newsletter/subscribe] Brevo HTTP ${brevoRes.status}`);
    logResponseKeyNames("Newsletter/subscribe", data);

    return NextResponse.json(
      { error: "Unable to subscribe right now. Please try again." },
      { status: 502 }
    );
  } catch {
    console.error("[Newsletter/subscribe] Network error calling Brevo");
    return NextResponse.json(
      { error: "Unable to subscribe right now. Please try again." },
      { status: 503 }
    );
  }
}
