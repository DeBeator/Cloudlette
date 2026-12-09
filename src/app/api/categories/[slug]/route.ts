import { NextResponse } from "next/server";
import { getLiveCategories } from "@/lib/api/catalog";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const lower = slug.toLowerCase();
    const categories = await getLiveCategories();

    const category = categories.find(
      (c) =>
        c.slug === lower ||
        c.slug === `${lower}s` ||
        c.id === slug
    );

    if (!category) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }

    return NextResponse.json(category, { status: 200 });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to load category from backend";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
