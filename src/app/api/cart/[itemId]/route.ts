import { NextResponse } from "next/server";
import {
  backendFetch,
  clearAuthCookies,
  extractBackendError,
  safeParseJson,
} from "@/lib/api/backend";
import { fetchServerCartResponse } from "@/lib/api/cart-server";

export async function PUT(
  request: Request,
  context: { params: Promise<{ itemId: string }> }
) {
  try {
    const { itemId } = await context.params;
    const body = await request.json();
    const quantity = Number(body?.quantity ?? body?.qty ?? 0);

    if (!itemId || !Number.isFinite(quantity) || quantity < 1) {
      return NextResponse.json(
        { error: "Valid cartItemId and quantity >= 1 are required" },
        { status: 400 }
      );
    }

    const { response, refreshedTokens, shouldClearCookies } = await backendFetch(
      `/api/Cart/items/${encodeURIComponent(itemId)}`,
      {
        method: "PUT",
        body: JSON.stringify({ cartItemId: itemId, quantity }),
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
      { error: "Unable to update cart item" },
      { status: 503 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ itemId: string }> }
) {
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
  } catch {
    return NextResponse.json(
      { error: "Unable to remove cart item" },
      { status: 503 }
    );
  }
}
