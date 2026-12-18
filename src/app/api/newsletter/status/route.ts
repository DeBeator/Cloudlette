import { NextResponse } from "next/server";

export async function GET() {
  const apiKey = process.env.NEWSLETTER_API_KEY?.trim();
  const rawListId = process.env.NEWSLETTER_LIST_ID?.trim();
  const listId = rawListId ? Number(rawListId) : NaN;

  const enabled = Boolean(
    apiKey && rawListId && Number.isInteger(listId) && listId > 0
  );

  return NextResponse.json({ enabled }, { status: 200 });
}
