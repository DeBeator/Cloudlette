import { logResponseKeyNames, unwrapEnvelope } from "@/lib/api/backend";

export interface ShippingZone {
  id: string;
  location: string;
  shippingFee: number;
  estimatedDeliveryTime: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// ASSUMED: Backend ShippingZone object uses id/shippingZoneId, location/name, shippingFee/fee, estimatedDeliveryTime.
export function mapShippingZone(entry: unknown): ShippingZone | null {
  if (!isRecord(entry)) return null;
  const id =
    (typeof entry.id === "string" && entry.id) ||
    (typeof entry.shippingZoneId === "string" && entry.shippingZoneId) ||
    "";
  if (!id) return null;

  return {
    id,
    location:
      (typeof entry.location === "string" && entry.location) ||
      (typeof entry.name === "string" && entry.name) ||
      "Delivery Zone",
    shippingFee:
      typeof entry.shippingFee === "number"
        ? entry.shippingFee
        : typeof entry.fee === "number"
          ? entry.fee
          : 0,
    estimatedDeliveryTime:
      (typeof entry.estimatedDeliveryTime === "string" && entry.estimatedDeliveryTime) ||
      "",
  };
}

export function mapShippingZoneList(payload: unknown): ShippingZone[] {
  const unwrapped = unwrapEnvelope<unknown>(payload);
  const rawList = Array.isArray(unwrapped)
    ? unwrapped
    : isRecord(unwrapped) && Array.isArray(unwrapped.items)
      ? unwrapped.items
      : null;

  if (!rawList) {
    if (unwrapped !== null) {
      logResponseKeyNames("ShippingZones/GET", payload);
    }
    return [];
  }

  return rawList
    .map(mapShippingZone)
    .filter((z): z is ShippingZone => z !== null);
}
