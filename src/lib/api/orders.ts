import { logResponseKeyNames, unwrapEnvelope } from "@/lib/api/backend";
import type { Order, OrderItem } from "@/types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeStatus(raw: unknown): Order["status"] {
  if (typeof raw !== "string") return "pending";
  const lower = raw.toLowerCase();
  if (lower.includes("deliver")) return "delivered";
  if (lower.includes("ship") || lower.includes("dispatch")) return "shipped";
  if (lower.includes("confirm") || lower.includes("paid") || lower.includes("process")) {
    return "confirmed";
  }
  if (lower.includes("cancel") || lower.includes("fail")) return "cancelled";
  return "pending";
}

// ASSUMED: Backend OrderItem uses productName/name, sku, color, size, unitPrice/price, quantity/qty, totalPrice/lineTotal.
function mapOrderItem(entry: unknown): OrderItem | null {
  if (!isRecord(entry)) return null;
  const qty =
    typeof entry.quantity === "number"
      ? entry.quantity
      : typeof entry.qty === "number"
        ? entry.qty
        : 1;
  const unitPrice =
    typeof entry.unitPrice === "number"
      ? entry.unitPrice
      : typeof entry.price === "number"
        ? entry.price
        : 0;
  const totalPrice =
    typeof entry.totalPrice === "number"
      ? entry.totalPrice
      : typeof entry.lineTotal === "number"
        ? entry.lineTotal
        : unitPrice * qty;

  const image =
    (typeof entry.imageUrl === "string" && entry.imageUrl) ||
    (typeof entry.productImageUrl === "string" && entry.productImageUrl) ||
    (typeof entry.image === "string" && entry.image) ||
    (typeof entry.thumbnailUrl === "string" && entry.thumbnailUrl) ||
    undefined;

  return {
    name:
      (typeof entry.productName === "string" && entry.productName) ||
      (typeof entry.name === "string" && entry.name) ||
      "Item",
    sku: (typeof entry.sku === "string" && entry.sku) || "",
    color: (typeof entry.color === "string" && entry.color) || "",
    size: typeof entry.size === "string" && entry.size ? entry.size : null,
    unitPrice,
    qty,
    totalPrice,
    image,
  };
}

// ASSUMED: Backend Order uses id/orderId, orderNumber/reference, createdAt/orderDate/date, status/orderStatus, items/orderItems, subtotal/subTotal, shippingFee, totalAmount/total.
export function mapBackendOrder(payload: unknown): Order | null {
  const unwrapped = unwrapEnvelope<unknown>(payload);
  if (!isRecord(unwrapped)) return null;

  const id =
    (typeof unwrapped.id === "string" && unwrapped.id) ||
    (typeof unwrapped.orderId === "string" && unwrapped.orderId) ||
    "";
  if (!id) {
    logResponseKeyNames("Order/map", payload);
    return null;
  }

  const rawItems = Array.isArray(unwrapped.items)
    ? unwrapped.items
    : Array.isArray(unwrapped.orderItems)
      ? unwrapped.orderItems
      : [];
  const items = rawItems
    .map(mapOrderItem)
    .filter((i): i is OrderItem => i !== null);

  const subtotal =
    typeof unwrapped.subtotal === "number"
      ? unwrapped.subtotal
      : typeof unwrapped.subTotal === "number"
        ? unwrapped.subTotal
        : 0;
  const shippingFee =
    typeof unwrapped.shippingFee === "number" ? unwrapped.shippingFee : 0;
  const total =
    typeof unwrapped.totalAmount === "number"
      ? unwrapped.totalAmount
      : typeof unwrapped.total === "number"
        ? unwrapped.total
        : subtotal + shippingFee;

  const addrObj = isRecord(unwrapped.shippingAddress)
    ? unwrapped.shippingAddress
    : isRecord(unwrapped.deliveryAddress)
      ? unwrapped.deliveryAddress
      : isRecord(unwrapped.address)
        ? unwrapped.address
        : null;

  const formattedAddress =
    (typeof unwrapped.address === "string" && unwrapped.address) ||
    (typeof unwrapped.shippingAddress === "string" && unwrapped.shippingAddress) ||
    (typeof unwrapped.deliveryAddress === "string" && unwrapped.deliveryAddress) ||
    (addrObj
      ? [addrObj.street ?? addrObj.addressLine1, addrObj.city, addrObj.state, addrObj.country]
          .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
          .join(", ")
      : [
          unwrapped.shippingStreet,
          unwrapped.shippingCity,
          unwrapped.shippingState,
          unwrapped.shippingCountry,
        ]
          .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
          .join(", ") || undefined);

  const zoneObj = isRecord(unwrapped.shippingZone) ? unwrapped.shippingZone : null;
  const shippingZoneId =
    (typeof unwrapped.shippingZoneId === "string" && unwrapped.shippingZoneId) ||
    (zoneObj && typeof zoneObj.id === "string" && zoneObj.id) ||
    undefined;
  const shippingZoneName =
    (typeof unwrapped.shippingOption === "string" && unwrapped.shippingOption.trim()) ||
    (zoneObj && typeof zoneObj.location === "string" && zoneObj.location.trim()) ||
    (typeof unwrapped.shippingZoneName === "string" && unwrapped.shippingZoneName.trim()) ||
    (typeof unwrapped.shippingLocation === "string" && unwrapped.shippingLocation.trim()) ||
    undefined;
  const estimatedDelivery =
    (zoneObj &&
      typeof zoneObj.estimatedDeliveryTime === "string" &&
      zoneObj.estimatedDeliveryTime.trim()) ||
    (typeof unwrapped.estimatedDeliveryTime === "string" &&
      unwrapped.estimatedDeliveryTime.trim()) ||
    (typeof unwrapped.estimatedDelivery === "string" &&
      unwrapped.estimatedDelivery.trim()) ||
    undefined;

  const isPickup = Boolean(
    shippingZoneName && /pick\s*up/i.test(shippingZoneName)
  );

  return {
    id,
    orderNumber:
      (typeof unwrapped.orderNumber === "string" && unwrapped.orderNumber) ||
      (typeof unwrapped.reference === "string" && unwrapped.reference) ||
      id,
    date:
      (typeof unwrapped.createdAt === "string" && unwrapped.createdAt) ||
      (typeof unwrapped.orderDate === "string" && unwrapped.orderDate) ||
      (typeof unwrapped.date === "string" && unwrapped.date) ||
      new Date().toISOString(),
    status: normalizeStatus(unwrapped.status ?? unwrapped.orderStatus),
    deliveryType: isPickup ? "pickup" : "delivery",
    shippingZoneId,
    shippingZoneName,
    estimatedDelivery,
    address: formattedAddress,
    customer: {
      name:
        (addrObj && typeof addrObj.fullName === "string" && addrObj.fullName) ||
        (typeof unwrapped.customerName === "string" && unwrapped.customerName) ||
        (typeof unwrapped.fullName === "string" && unwrapped.fullName) ||
        "",
      email:
        (typeof unwrapped.customerEmail === "string" && unwrapped.customerEmail) ||
        (typeof unwrapped.email === "string" && unwrapped.email) ||
        "",
      phone:
        (addrObj && typeof addrObj.phoneNumber === "string" && addrObj.phoneNumber) ||
        (addrObj && typeof addrObj.phone === "string" && addrObj.phone) ||
        (typeof unwrapped.customerPhone === "string" && unwrapped.customerPhone) ||
        (typeof unwrapped.phoneNumber === "string" && unwrapped.phoneNumber) ||
        (typeof unwrapped.phone === "string" && unwrapped.phone) ||
        "",
    },
    items,
    subtotal,
    shippingFee,
    total,
  };
}

export function mapBackendOrderList(payload: unknown): Order[] {
  const unwrapped = unwrapEnvelope<unknown>(payload);
  const rawList = Array.isArray(unwrapped)
    ? unwrapped
    : isRecord(unwrapped) && Array.isArray(unwrapped.items)
      ? unwrapped.items
      : null;

  if (!rawList) {
    if (unwrapped !== null) {
      logResponseKeyNames("Order/GET", payload);
    }
    return [];
  }

  return rawList
    .map((entry) => mapBackendOrder(entry))
    .filter((o): o is Order => o !== null);
}
