import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/admin-auth";

export const dynamic = "force-dynamic";

interface BrevoContact {
  email?: string;
  attributes?: {
    FIRSTNAME?: string;
    LASTNAME?: string;
    NAME?: string;
  };
  createdAt?: string;
}

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const apiKey = process.env.NEWSLETTER_API_KEY?.trim();
  const listId = process.env.NEWSLETTER_LIST_ID?.trim().replace(/^#/, "");

  if (!apiKey || !listId) {
    return NextResponse.json(
      {
        connected: false,
        message: "Brevo isn't connected yet (missing NEWSLETTER_API_KEY or NEWSLETTER_LIST_ID).",
        subscribers: [],
      },
      { status: 200 }
    );
  }

  try {
    const res = await fetch(
      `https://api.brevo.com/v3/contacts/lists/${encodeURIComponent(listId)}/contacts?limit=100`,
      {
        method: "GET",
        headers: {
          "api-key": apiKey,
          Accept: "application/json",
        },
      }
    );

    const data = (await res.json().catch(() => null)) as {
      contacts?: BrevoContact[];
      message?: string;
    } | null;

    if (!res.ok) {
      return NextResponse.json(
        { error: data?.message || "Unable to load subscribers from Brevo." },
        { status: 502 }
      );
    }

    const subscribers = (data?.contacts || [])
      .filter((c): c is BrevoContact & { email: string } => typeof c.email === "string" && c.email.length > 0)
      .map((c) => ({
        email: c.email,
        name:
          c.attributes?.NAME ||
          [c.attributes?.FIRSTNAME, c.attributes?.LASTNAME]
            .filter(Boolean)
            .join(" ") ||
          "",
        createdAt: c.createdAt || null,
      }));

    return NextResponse.json({ connected: true, subscribers }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to load subscribers right now." },
      { status: 503 }
    );
  }
}
