import { NextResponse } from "next/server";
import {
  backendFetch,
  extractBackendError,
  logResponseKeyNames,
  safeParseJson,
  setAuthCookies,
  clearAuthCookies,
  unwrapEnvelope,
  type ExtractedTokens,
} from "@/lib/api/backend";
import type { CartItem } from "@/store/useCartStore";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// ASSUMED: Backend GET /api/Cart returns items either as data[] or data.items[], with cart item fields like id/cartItemId, productId, productVariantId/variantId, productName/name, unitPrice/price, quantity, color, size, imageUrl/image.
export function mapBackendCart(payload: unknown): {
  items: CartItem[];
  subtotal: number | null;
  unexpectedShape: boolean;
} {
  const unwrapped = unwrapEnvelope<unknown>(payload);

  let rawItems: unknown[] | null = null;
  let subtotal: number | null = null;

  if (Array.isArray(unwrapped)) {
    rawItems = unwrapped;
  } else if (isRecord(unwrapped)) {
    if (Array.isArray(unwrapped.items)) {
      rawItems = unwrapped.items;
    } else if (Array.isArray(unwrapped.cartItems)) {
      rawItems = unwrapped.cartItems;
    }
    if (typeof unwrapped.subtotal === "number") {
      subtotal = unwrapped.subtotal;
    } else if (typeof unwrapped.totalAmount === "number") {
      subtotal = unwrapped.totalAmount;
    } else if (typeof unwrapped.total === "number") {
      subtotal = unwrapped.total;
    }
  }

  if (!rawItems) {
    return { items: [], subtotal, unexpectedShape: unwrapped !== null };
  }

  const items: CartItem[] = [];
  for (const entry of rawItems) {
    if (!isRecord(entry)) continue;

    const id =
      (typeof entry.id === "string" && entry.id) ||
      (typeof entry.cartItemId === "string" && entry.cartItemId) ||
      (typeof entry.productVariantId === "string" && entry.productVariantId) ||
      "";
    const variantId =
      (typeof entry.productVariantId === "string" && entry.productVariantId) ||
      (typeof entry.variantId === "string" && entry.variantId) ||
      id;
    const productId =
      (typeof entry.productId === "string" && entry.productId) || "";
    const name =
      (typeof entry.productName === "string" && entry.productName) ||
      (typeof entry.name === "string" && entry.name) ||
      "Product";
    const category =
      (typeof entry.categoryName === "string" && entry.categoryName) ||
      (typeof entry.category === "string" && entry.category) ||
      "";
    const price =
      typeof entry.unitPrice === "number"
        ? entry.unitPrice
        : typeof entry.price === "number"
          ? entry.price
          : 0;
    const quantity =
      typeof entry.quantity === "number"
        ? entry.quantity
        : typeof entry.qty === "number"
          ? entry.qty
          : 1;
    const image =
      (typeof entry.imageUrl === "string" && entry.imageUrl) ||
      (typeof entry.image === "string" && entry.image) ||
      "";
    const color =
      (typeof entry.color === "string" && entry.color) || "Default";
    const size =
      typeof entry.size === "string" && entry.size.trim()
        ? entry.size.trim()
        : null;

    if (!id && !variantId) continue;

    items.push({
      id: id || variantId,
      productId,
      variantId,
      name,
      category,
      price,
      image,
      color,
      size,
      quantity,
    });
  }

  return { items, subtotal, unexpectedShape: false };
}

export async function fetchServerCartResponse(
  priorRefreshedTokens?: ExtractedTokens | null
): Promise<NextResponse> {
  const { response, refreshedTokens, shouldClearCookies } = await backendFetch(
    "/api/Cart",
    { method: "GET" }
  );

  const tokensToSet = refreshedTokens ?? priorRefreshedTokens ?? null;
  const body = await safeParseJson(response);
  const isEnvelopeFailure =
    isRecord(body) && "success" in body && body.success === false;

  if (!response.ok || isEnvelopeFailure) {
    const res = NextResponse.json(
      { error: extractBackendError(body, response.status) },
      { status: response.status >= 400 ? response.status : 400 }
    );
    if (shouldClearCookies) clearAuthCookies(res);
    return res;
  }

  const mapped = mapBackendCart(body);
  if (mapped.unexpectedShape) {
    logResponseKeyNames("Cart/GET", body);
  }

  const res = NextResponse.json(
    { items: mapped.items, subtotal: mapped.subtotal },
    { status: 200 }
  );
  if (tokensToSet?.accessToken) {
    setAuthCookies(res, {
      accessToken: tokensToSet.accessToken,
      refreshToken: tokensToSet.refreshToken,
    });
  }
  return res;
}
