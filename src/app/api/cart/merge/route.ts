import { NextResponse } from "next/server";
import { backendFetch, type ExtractedTokens } from "@/lib/api/backend";
import { fetchServerCartResponse } from "@/lib/api/cart-server";

interface MergeItemInput {
  productVariantId?: string;
  variantId?: string;
  quantity?: number;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const items: MergeItemInput[] = Array.isArray(body?.items) ? body.items : [];

    let lastTokens: ExtractedTokens | null = null;
    for (const item of items) {
      const productVariantId = item.productVariantId ?? item.variantId;
      const quantity = Number(item.quantity ?? 1);
      if (!productVariantId || !Number.isFinite(quantity) || quantity < 1) {
        continue;
      }

      const { refreshedTokens } = await backendFetch("/api/Cart/items", {
        method: "POST",
        body: JSON.stringify({ productVariantId, quantity }),
      });
      if (refreshedTokens?.accessToken) {
        lastTokens = refreshedTokens;
      }
    }

    return await fetchServerCartResponse(lastTokens);
  } catch {
    return NextResponse.json(
      { error: "Unable to merge cart with server" },
      { status: 503 }
    );
  }
}
