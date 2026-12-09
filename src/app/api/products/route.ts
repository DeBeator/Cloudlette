import { NextResponse } from "next/server";
import { getLiveProducts } from "@/lib/api/catalog";

function normalizeCategoryFilter(value: string): string {
  const lower = value.toLowerCase().trim();
  if (lower === "bags") return "bag";
  if (lower === "shoes") return "shoe";
  if (lower === "tops") return "top";
  if (lower === "new-arrivals") return "new-arrival";
  return lower;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const tag = searchParams.get("tag");
    const search = searchParams.get("search");
    const sort = searchParams.get("sort");

    let products = await getLiveProducts();

    if (category) {
      const normalized = normalizeCategoryFilter(category);
      products = products.filter(
        (p) =>
          p.category.toLowerCase() === normalized ||
          p.tags.some((t) => t.toLowerCase() === normalized)
      );
    }

    if (tag) {
      const normalizedTag = normalizeCategoryFilter(tag);
      products = products.filter((p) =>
        p.tags.some((t) => t.toLowerCase() === normalizedTag)
      );
    }

    if (search) {
      const q = search.toLowerCase().trim();
      products = products.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      );
    }

    if (sort === "price-asc") {
      products.sort((a, b) => a.price - b.price);
    } else if (sort === "price-desc") {
      products.sort((a, b) => b.price - a.price);
    }

    return NextResponse.json(products, { status: 200 });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to load products from backend";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
