import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/admin-auth";
import { readJsonBody, verifyOrigin } from "@/lib/api/backend";
import { validateBoundedText, validateEmail } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const originError = verifyOrigin(req);
  if (originError) return originError;

  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const apiKey = process.env.NEWSLETTER_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: "Brevo isn't connected yet (missing NEWSLETTER_API_KEY)." },
      { status: 503 }
    );
  }

  const bodyResult = await readJsonBody(req);
  if (!bodyResult.ok) return bodyResult.response;

  const raw =
    typeof bodyResult.data === "object" && bodyResult.data !== null
      ? (bodyResult.data as Record<string, unknown>)
      : {};

  const subjectRes = validateBoundedText(raw.subject, "Subject", 1, 150);
  if (!subjectRes.ok) {
    return NextResponse.json({ error: subjectRes.error }, { status: 400 });
  }

  const htmlInput = typeof raw.htmlContent === "string" ? raw.htmlContent.trim() : "";
  const messageText = typeof raw.body === "string" ? raw.body.trim() : "";

  if (!htmlInput && !messageText) {
    return NextResponse.json({ error: "Message is required." }, { status: 400 });
  }
  if (htmlInput.length > 500000 || messageText.length > 5000) {
    return NextResponse.json({ error: "Message is too long." }, { status: 400 });
  }

  const rawEmails = Array.isArray(raw.emails) ? raw.emails : [];
  const validEmails: string[] = [];
  for (const entry of rawEmails.slice(0, 100)) {
    const emailRes = validateEmail(entry);
    if (emailRes.ok) {
      validEmails.push(emailRes.value);
    }
  }

  if (validEmails.length === 0) {
    return NextResponse.json(
      { error: "Select at least one valid subscriber." },
      { status: 400 }
    );
  }

  const senderEmail =
    process.env.NEWSLETTER_SENDER_EMAIL?.trim() || "Hercloudlette@gmail.com";
  const senderName =
    process.env.NEWSLETTER_SENDER_NAME?.trim() || "Cloudlette";

  const finalHtml =
    htmlInput ||
    `<div style="font-family:sans-serif;line-height:1.6;color:#1E1815;">${messageText
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\n/g, "<br/>")}</div>`;

  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: validEmails.map((email) => ({ email })),
        subject: subjectRes.value,
        htmlContent: finalHtml,
      }),
    });

    const data = (await res.json().catch(() => null)) as { message?: string } | null;
    if (!res.ok) {
      return NextResponse.json(
        { error: data?.message || "Failed to send email via Brevo." },
        { status: 502 }
      );
    }

    return NextResponse.json(
      { success: true, sentCount: validEmails.length },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to send email right now." },
      { status: 503 }
    );
  }
}
