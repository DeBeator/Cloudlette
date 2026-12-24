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
          htmlContent: `<div style="font-family:sans-serif;line-height:1.6;color:#1E1815;">
<p>Hello,</p>
<p>We’re so happy to have you here!🤍</p>
<p>Thank you for subscribing to Cloudlette. You’ll be among the first to hear about our latest arrivals, restocks, special offers and little updates from us.</p>
<p>We look forward to keeping you in the loop.</p>
<p>With love,<br/>Cloudlette Store</p>
</div>`,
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
