import { NextResponse } from "next/server";
import {
  backendFetch,
  clearAuthCookies,
  extractBackendError,
  safeParseJson,
  setAuthCookies,
} from "@/lib/api/backend";
import { mapBackendOrder } from "@/lib/api/orders";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { response, refreshedTokens, shouldClearCookies } = await backendFetch(
      `/api/Order/${encodeURIComponent(id)}`,
      { method: "GET" }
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

    const order = mapBackendOrder(data);
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const res = NextResponse.json(order, { status: 200 });
    if (refreshedTokens?.accessToken) {
      setAuthCookies(res, {
        accessToken: refreshedTokens.accessToken,
        refreshToken: refreshedTokens.refreshToken,
      });
    }
    return res;
  } catch {
    return NextResponse.json(
      { error: "Unable to load order" },
      { status: 503 }
    );
  }
}
