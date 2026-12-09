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

export async function PUT(
  request: Request,
  context: { params: Promise<{ itemId: string }> }
) {
  const originError = verifyOrigin(request);
  if (originError) return originError;

  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const { itemId } = await context.params;
  const body =
    typeof parsed.data === "object" && parsed.data !== null
      ? (parsed.data as Record<string, unknown>)
      : {};
  const qtyRes = validateCartQuantity(body.quantity ?? body.qty);

  if (!itemId || !qtyRes.ok) {
    const errMsg = !qtyRes.ok ? qtyRes.error : "Valid cartItemId is required";
    return NextResponse.json(
      { error: errMsg, fieldErrors: { quantity: errMsg } },
      { status: 400 }
    );
  }

  try {
    const { response, refreshedTokens, shouldClearCookies } = await backendFetch(
      `/api/Cart/items/${encodeURIComponent(itemId)}`,
      {
        method: "PUT",
        body: JSON.stringify({ cartItemId: itemId, quantity: qtyRes.value }),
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
      { error: "Unable to update cart item" },
      { status: 503 }
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ itemId: string }> }
) {
  const originError = verifyOrigin(request);
  if (originError) return originError;

  try {
    const { itemId } = await context.params;
    const { response, refreshedTokens, shouldClearCookies } = await backendFetch(
      `/api/Cart/items/${encodeURIComponent(itemId)}`,
      { method: "DELETE" }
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
      { error: "Unable to remove cart item" },
      { status: 503 }
    );
  }
}
