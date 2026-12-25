import { NextResponse } from "next/server";
import {
  backendFetch,
  clearAuthCookies,
  extractBackendError,
  safeParseJson,
  setAuthCookies,
  unwrapEnvelope,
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

    if (!order.estimatedDelivery || !order.shippingZoneName) {
      try {
        const zonesRes = await backendFetch("/api/shipping/zones", {
          method: "GET",
          skipAuth: true,
        });
        if (zonesRes.response.ok) {
          const zonesRaw = await safeParseJson(zonesRes.response);
          const zones = unwrapEnvelope<unknown>(zonesRaw);
          if (Array.isArray(zones)) {
            type ZoneRec = {
              id?: string;
              location?: string;
              shippingFee?: number;
              fee?: number;
              estimatedDeliveryTime?: string;
            };
            const list = zones as ZoneRec[];
            const byId = order.shippingZoneId
              ? list.find((z) => z.id === order.shippingZoneId)
              : undefined;
            const feeMatches = list.filter(
              (z) =>
                (typeof z.shippingFee === "number" ? z.shippingFee : z.fee) ===
                order.shippingFee
            );
            const matched = byId ?? (feeMatches.length === 1 ? feeMatches[0] : undefined);
            if (matched) {
              if (!order.shippingZoneName && typeof matched.location === "string") {
                order.shippingZoneName = matched.location.trim();
              }
              if (
                !order.estimatedDelivery &&
                typeof matched.estimatedDeliveryTime === "string"
              ) {
                order.estimatedDelivery = matched.estimatedDeliveryTime.trim();
              }
              if (order.shippingZoneName && /pick\s*up/i.test(order.shippingZoneName)) {
                order.deliveryType = "pickup";
              }
            }
          }
        }
      } catch {
        // Ignore zone enrichment errors
      }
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
