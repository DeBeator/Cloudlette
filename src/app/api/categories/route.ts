import { NextResponse } from "next/server";
import { getLiveCategories } from "@/lib/api/catalog";

export async function GET() {
  try {
    const categories = await getLiveCategories();
    return NextResponse.json(categories, { status: 200 });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to load categories from backend";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
