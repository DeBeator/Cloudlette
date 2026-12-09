export const NIGERIAN_STATES = [
  "Abia",
  "Adamawa",
  "Akwa Ibom",
  "Anambra",
  "Bauchi",
  "Bayelsa",
  "Benue",
  "Borno",
  "Cross River",
  "Delta",
  "Ebonyi",
  "Edo",
  "Ekiti",
  "Enugu",
  "FCT (Abuja)",
  "Gombe",
  "Imo",
  "Jigawa",
  "Kaduna",
  "Kano",
  "Katsina",
  "Kebbi",
  "Kogi",
  "Kwara",
  "Lagos",
  "Nasarawa",
  "Niger",
  "Ogun",
  "Ondo",
  "Osun",
  "Oyo",
  "Plateau",
  "Rivers",
  "Sokoto",
  "Taraba",
  "Yobe",
  "Zamfara",
] as const;

const NIGERIAN_STATE_SET = new Set<string>(NIGERIAN_STATES);
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NAME_REGEX = /^[\p{L}\s'-]+$/u;
const HAS_LETTER_REGEX = /\p{L}/u;
const LOCAL_NG_PHONE_REGEX = /^0[789][01]\d{8}$/;
const INTL_NG_PHONE_REGEX = /^(?:\+?234)([789][01]\d{8})$/;
const SKU_REGEX = /^[A-Za-z0-9_-]{1,40}$/;

export function sanitizePhoneInput(raw: string): string {
  const stripped = raw.replace(/[\s\-()]/g, "");
  let result = "";
  for (let i = 0; i < stripped.length; i++) {
    const ch = stripped[i];
    if (ch >= "0" && ch <= "9") {
      result += ch;
    } else if (ch === "+" && result.length === 0) {
      result += ch;
    }
  }
  return result.slice(0, 14);
}

// ASSUMED: Backend expects Nigerian mobile numbers normalised to 11-digit local form (0XXXXXXXXXX).
export function normalizeNigerianPhone(
  raw: unknown
): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof raw !== "string") {
    return { ok: false, error: "Enter a valid Nigerian phone number" };
  }
  const cleaned = raw.replace(/[\s\-()]/g, "");
  if (LOCAL_NG_PHONE_REGEX.test(cleaned)) {
    return { ok: true, value: cleaned };
  }
  const intlMatch = cleaned.match(INTL_NG_PHONE_REGEX);
  if (intlMatch) {
    return { ok: true, value: `0${intlMatch[1]}` };
  }
  return { ok: false, error: "Enter a valid Nigerian phone number" };
}

export function validateEmail(
  raw: unknown
): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof raw !== "string") {
    return { ok: false, error: "Please enter a valid email address." };
  }
  const normalized = raw.trim().toLowerCase();
  if (!normalized || normalized.length > 254 || !EMAIL_REGEX.test(normalized)) {
    return { ok: false, error: "Please enter a valid email address." };
  }
  return { ok: true, value: normalized };
}

export function validateName(
  raw: unknown,
  label = "Full name"
): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof raw !== "string") {
    return { ok: false, error: `${label} is required.` };
  }
  const trimmed = raw.trim();
  if (trimmed.length < 1 || trimmed.length > 50) {
    return { ok: false, error: `${label} must be between 1 and 50 characters.` };
  }
  if (!NAME_REGEX.test(trimmed) || !HAS_LETTER_REGEX.test(trimmed)) {
    return {
      ok: false,
      error: `${label} may only contain letters, spaces, hyphens, and apostrophes.`,
    };
  }
  return { ok: true, value: trimmed };
}

export function validatePassword(
  raw: unknown
): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof raw !== "string" || raw.length < 8 || raw.length > 128) {
    return {
      ok: false,
      error: "Password must be between 8 and 128 characters.",
    };
  }
  return { ok: true, value: raw };
}

export function validateAddressPayload(body: Record<string, unknown>):
  | {
      ok: true;
      value: {
        fullName: string;
        phoneNumber: string;
        street: string;
        city: string;
        state: string;
        country: string;
        postalCode: string;
        isDefault: boolean;
      };
    }
  | { ok: false; error: string; fieldErrors: Record<string, string> } {
  const fieldErrors: Record<string, string> = {};

  const fullNameRes = validateName(body.fullName, "Full name");
  if (!fullNameRes.ok) fieldErrors.fullName = fullNameRes.error;

  const phoneRes = normalizeNigerianPhone(body.phoneNumber);
  if (!phoneRes.ok) fieldErrors.phoneNumber = phoneRes.error;

  const street = typeof body.street === "string" ? body.street.trim() : "";
  if (street.length < 3 || street.length > 120) {
    fieldErrors.street = "Street address must be between 3 and 120 characters.";
  }

  const city = typeof body.city === "string" ? body.city.trim() : "";
  if (city.length < 2 || city.length > 60) {
    fieldErrors.city = "City must be between 2 and 60 characters.";
  }

  const rawState = typeof body.state === "string" ? body.state.trim() : "";
  const state = rawState === "Abuja (FCT)" ? "FCT (Abuja)" : rawState;
  if (!NIGERIAN_STATE_SET.has(state)) {
    fieldErrors.state = "Please select a valid Nigerian state.";
  }

  const country =
    typeof body.country === "string" && body.country.trim()
      ? body.country.trim().slice(0, 60)
      : "Nigeria";

  const postalCode =
    typeof body.postalCode === "string" ? body.postalCode.trim() : "";
  if (postalCode && (!/^\d+$/.test(postalCode) || postalCode.length > 10)) {
    fieldErrors.postalCode = "Postal code must be digits only (max 10).";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      error: Object.values(fieldErrors)[0],
      fieldErrors,
    };
  }

  return {
    ok: true,
    value: {
      fullName: fullNameRes.ok ? fullNameRes.value : "",
      phoneNumber: phoneRes.ok ? phoneRes.value : "",
      street,
      city,
      state,
      country,
      postalCode,
      isDefault: Boolean(body.isDefault),
    },
  };
}

export function validateCartQuantity(
  raw: unknown,
  maxStock?: number
): { ok: true; value: number } | { ok: false; error: string } {
  const num = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isInteger(num) || num < 1) {
    return { ok: false, error: "Quantity must be an integer of at least 1." };
  }
  if (maxStock !== undefined && num > maxStock) {
    return { ok: false, error: `Quantity cannot exceed available stock (${maxStock}).` };
  }
  return { ok: true, value: num };
}

export function validateSearchQuery(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.trim().slice(0, 100);
}

export function validatePrice(
  raw: unknown
): { ok: true; value: number } | { ok: false; error: string } {
  const num = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(num) || num < 0) {
    return { ok: false, error: "Price must be a number greater than or equal to 0." };
  }
  if (Math.round(num * 100) !== num * 100) {
    return { ok: false, error: "Price may have at most 2 decimal places." };
  }
  return { ok: true, value: num };
}

export function validateStock(
  raw: unknown
): { ok: true; value: number } | { ok: false; error: string } {
  const num = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isInteger(num) || num < 0) {
    return { ok: false, error: "Stock must be a whole number >= 0." };
  }
  return { ok: true, value: num };
}

export function validateSku(
  raw: unknown
): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof raw !== "string") {
    return { ok: true, value: "" };
  }
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: "" };
  if (!SKU_REGEX.test(trimmed)) {
    return {
      ok: false,
      error: "SKU must be 1-40 characters using letters, numbers, _ or -.",
    };
  }
  return { ok: true, value: trimmed };
}

export function validateBoundedText(
  raw: unknown,
  label: string,
  minLen: number,
  maxLen: number
): { ok: true; value: string } | { ok: false; error: string } {
  const trimmed = typeof raw === "string" ? raw.trim() : "";
  if (trimmed.length < minLen || trimmed.length > maxLen) {
    return {
      ok: false,
      error: `${label} must be between ${minLen} and ${maxLen} characters.`,
    };
  }
  return { ok: true, value: trimmed };
}
