import { NextResponse } from "next/server";
import {
  backendFetch,
  clearAuthCookies,
  extractBackendError,
  safeParseJson,
} from "@/lib/api/backend";
import { fetchServerCartResponse } from "@/lib/api/cart-server";

export async function GET() {
  try {
    return await fetchServerCartResponse();
  } catch {
    return NextResponse.json(
      { error: "Unable to load cart from server" },
      { status: 503 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const productVariantId = body?.productVariantId ?? body?.variantId;
    const quantity = Number(body?.quantity ?? body?.qty ?? 1);

    if (!productVariantId || !Number.isFinite(quantity) || quantity < 1) {
      return NextResponse.json(
        { error: "Valid productVariantId and quantity are required" },
        { status: 400 }
      );
    }

    const { response, refreshedTokens, shouldClearCookies } = await backendFetch(
      "/api/Cart/items",
      {
        method: "POST",
        body: JSON.stringify({ productVariantId, quantity }),
      }
    );

    const data = await safeParseJson(response);
    const isEnvelopeFailure =
      typeof data === "object" &&
      data !== null &&
      "success" in data &&
      (data as { success?: unknown }).success === false;

    if (!response.ok || isEnvelopeFailure) {
      const res = NextResponse.json(
        { error: extractBackendError(data, response.status) },
        { status: response.status >= 400 ? response.status : 400 }
      );
      if (shouldClearCookies) clearAuthCookies(res);
      return res;
    }

    return await fetchServerCartResponse(refreshedTokens);
  } catch {
    return NextResponse.json(
      { error: "Unable to add item to cart" },
      { status: 503 }
    );
  }
}
