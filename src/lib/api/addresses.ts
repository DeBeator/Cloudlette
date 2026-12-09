import { logResponseKeyNames, unwrapEnvelope } from "@/lib/api/backend";

export interface Address {
  id: string;
  fullName: string;
  phoneNumber: string;
  street: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
  isDefault: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// ASSUMED: Backend Address object uses id/addressId, fullName, phoneNumber/phone, street, city, state, country, postalCode, isDefault.
export function mapBackendAddress(entry: unknown): Address | null {
  if (!isRecord(entry)) return null;
  const id =
    (typeof entry.id === "string" && entry.id) ||
    (typeof entry.addressId === "string" && entry.addressId) ||
    "";
  if (!id) return null;

  return {
    id,
    fullName: (typeof entry.fullName === "string" && entry.fullName) || "",
    phoneNumber:
      (typeof entry.phoneNumber === "string" && entry.phoneNumber) ||
      (typeof entry.phone === "string" && entry.phone) ||
      "",
    street: (typeof entry.street === "string" && entry.street) || "",
    city: (typeof entry.city === "string" && entry.city) || "",
    state: (typeof entry.state === "string" && entry.state) || "",
    country: (typeof entry.country === "string" && entry.country) || "Nigeria",
    postalCode: (typeof entry.postalCode === "string" && entry.postalCode) || "",
    isDefault: Boolean(entry.isDefault),
  };
}

export function mapBackendAddressList(payload: unknown): Address[] {
  const unwrapped = unwrapEnvelope<unknown>(payload);
  const rawList = Array.isArray(unwrapped)
    ? unwrapped
    : isRecord(unwrapped) && Array.isArray(unwrapped.items)
      ? unwrapped.items
      : null;

  if (!rawList) {
    if (unwrapped !== null) {
      logResponseKeyNames("Address/GET", payload);
    }
    return [];
  }

  return rawList
    .map(mapBackendAddress)
    .filter((a): a is Address => a !== null);
}
