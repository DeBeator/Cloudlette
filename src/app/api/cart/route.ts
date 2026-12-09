import { NextResponse } from "next/server";
import {
  BackendConfigError,
  backendFetch,
  clearAuthCookies,
  extractBackendError,
  readJsonBody,
  safeParseJson,
  verifyOrigin,
} from "@/lib/api/backend";
import { fetchServerCartResponse } from "@/lib/api/cart-server";
import { validateCartQuantity } from "@/lib/validation";

export async function GET() {
  try {
    return await fetchServerCartResponse();
  } catch (err: unknown) {
    if (err instanceof BackendConfigError) {
      return NextResponse.json(
        { error: "Service is temporarily unavailable." },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { error: "Unable to load cart from server" },
      { status: 503 }
    );
  }
}

export async function POST(request: Request) {
  const originError = verifyOrigin(request);
  if (originError) return originError;

  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const body =
    typeof parsed.data === "object" && parsed.data !== null
      ? (parsed.data as Record<string, unknown>)
      : {};
  const productVariantId =
    typeof body.productVariantId === "string"
      ? body.productVariantId.trim()
      : typeof body.variantId === "string"
        ? body.variantId.trim()
        : "";
  const qtyRes = validateCartQuantity(body.quantity ?? body.qty ?? 1);

  if (!productVariantId) {
    return NextResponse.json(
      { error: "Valid productVariantId is required", fieldErrors: { productVariantId: "Valid productVariantId is required" } },
      { status: 400 }
    );
  }
  if (!qtyRes.ok) {
    return NextResponse.json(
      { error: qtyRes.error, fieldErrors: { quantity: qtyRes.error } },
      { status: 400 }
    );
  }

  try {
    const { response, refreshedTokens, shouldClearCookies } = await backendFetch(
      "/api/Cart/items",
      {
        method: "POST",
        body: JSON.stringify({ productVariantId, quantity: qtyRes.value }),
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
  } catch (err: unknown) {
    if (err instanceof BackendConfigError) {
      return NextResponse.json(
        { error: "Service is temporarily unavailable." },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { error: "Unable to add item to cart" },
      { status: 503 }
    );
  }
}
