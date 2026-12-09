import { NextResponse } from "next/server";
import {
  BackendConfigError,
  backendFetch,
  readJsonBody,
  verifyOrigin,
  type ExtractedTokens,
} from "@/lib/api/backend";
import { fetchServerCartResponse } from "@/lib/api/cart-server";
import { validateCartQuantity } from "@/lib/validation";

interface MergeItemInput {
  productVariantId?: string;
  variantId?: string;
  quantity?: number;
}

export async function POST(request: Request) {
  const originError = verifyOrigin(request);
  if (originError) return originError;

  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;

  try {
    const body =
      typeof parsed.data === "object" && parsed.data !== null
        ? (parsed.data as { items?: unknown })
        : {};
    const items: MergeItemInput[] = Array.isArray(body.items) ? body.items : [];

    let lastTokens: ExtractedTokens | null = null;
    for (const item of items) {
      const productVariantId =
        typeof item.productVariantId === "string"
          ? item.productVariantId.trim()
          : typeof item.variantId === "string"
            ? item.variantId.trim()
            : "";
      const qtyRes = validateCartQuantity(item.quantity ?? 1);
      if (!productVariantId || !qtyRes.ok) continue;

      const { refreshedTokens } = await backendFetch("/api/Cart/items", {
        method: "POST",
        body: JSON.stringify({ productVariantId, quantity: qtyRes.value }),
      });
      if (refreshedTokens?.accessToken) {
        lastTokens = refreshedTokens;
      }
    }

    return await fetchServerCartResponse(lastTokens);
  } catch (err: unknown) {
    if (err instanceof BackendConfigError) {
      return NextResponse.json(
        { error: "Service is temporarily unavailable." },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { error: "Unable to merge cart with server" },
      { status: 503 }
    );
  }
}
