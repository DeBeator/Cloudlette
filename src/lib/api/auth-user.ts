import {
  getBackendUrl,
  safeParseJson,
  unwrapEnvelope,
} from "@/lib/api/backend";
import type { User } from "@/types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// ASSUMED: Backend user object uses id/userId, email, firstName+lastName or fullName, phoneNumber/phone, role.
export function mapBackendUser(payload: unknown, fallback?: Partial<User>): User | null {
  const unwrapped = unwrapEnvelope<unknown>(payload);
  const candidate =
    isRecord(unwrapped) && isRecord(unwrapped.user)
      ? unwrapped.user
      : isRecord(unwrapped)
        ? unwrapped
        : null;

  if (!candidate) {
    if (fallback?.email) {
      return {
        id: fallback.id || "",
        fullName: fallback.fullName || fallback.email,
        email: fallback.email,
        phone: fallback.phone,
        role: fallback.role,
      };
    }
    return null;
  }

  const email =
    (typeof candidate.email === "string" && candidate.email) || fallback?.email || "";
  if (!email) return null;

  const firstName = typeof candidate.firstName === "string" ? candidate.firstName.trim() : "";
  const lastName = typeof candidate.lastName === "string" ? candidate.lastName.trim() : "";
  const combinedName = [firstName, lastName].filter(Boolean).join(" ");
  const fullName =
    (typeof candidate.fullName === "string" && candidate.fullName.trim()) ||
    combinedName ||
    (typeof candidate.name === "string" && candidate.name.trim()) ||
    fallback?.fullName ||
    email;

  const phone =
    (typeof candidate.phoneNumber === "string" && candidate.phoneNumber) ||
    (typeof candidate.phone === "string" && candidate.phone) ||
    fallback?.phone;

  const rawRole = typeof candidate.role === "string" ? candidate.role.toLowerCase() : undefined;
  const rolesArray = Array.isArray(candidate.roles)
    ? candidate.roles.map((r) => String(r).toLowerCase())
    : [];
  const role: User["role"] =
    rawRole === "admin" || rolesArray.includes("admin")
      ? "admin"
      : rawRole === "customer" || rolesArray.includes("customer")
        ? "customer"
        : fallback?.role;

  const id =
    (typeof candidate.id === "string" && candidate.id) ||
    (typeof candidate.userId === "string" && candidate.userId) ||
    fallback?.id ||
    "";

  return { id, fullName, email, phone, role };
}

export async function fetchMeWithToken(
  accessToken: string,
  fallback?: Partial<User>
): Promise<User | null> {
  try {
    const res = await fetch(`${getBackendUrl()}/api/Auth/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });
    if (!res.ok) return mapBackendUser(null, fallback);
    const body = await safeParseJson(res);
    return mapBackendUser(body, fallback);
  } catch {
    return mapBackendUser(null, fallback);
  }
}
