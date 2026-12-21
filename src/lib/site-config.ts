export const SITE_URL = (
  process.env.NEXT_PUBLIC_APP_URL || "https://cloudlette.com.ng"
).replace(/\/+$/, "");

export const NEWSLETTER_ENABLED = true;

// Real business contact & social details
export const CONTACT_PHONE = "08104408304";
export const CONTACT_EMAIL = "Hercloudlette@gmail.com";
export const SUPPORT_EMAIL = CONTACT_EMAIL;
export const BUSINESS_LOCATION = "Berger, Lagos State, Nigeria";
export const BUSINESS_LOCATION_SHORT = "Berger, Lagos";
export const BUSINESS_ADDRESS = BUSINESS_LOCATION;
export const INSTAGRAM_URL = "https://www.instagram.com/bycloudlette";
export const TIKTOK_URL = "https://www.tiktok.com/@bycloudlette";
export const WHATSAPP_URL = "https://wa.me/message/23DKTWB4MIAEE1";

export const SOCIAL_LINKS = {
  instagram: INSTAGRAM_URL,
  tiktok: TIKTOK_URL,
  whatsapp: WHATSAPP_URL,
} as const;

// Announcement bar text (uppercased via CSS)
export const ANNOUNCEMENT_TEXT =
  "Same-day doorstep delivery within Lagos · Excluding Sundays";

// Free shipping threshold in NGN (leave null/undefined to hide progress bar)
export const FREE_SHIPPING_THRESHOLD: number | null = null;

// Canonical category slugs matching backend
export const CATEGORY_SLUGS = [
  "bags",
  "shoes",
  "tops",
  "jean",
  "stockings",
  "new-arrivals",
  "fast-selling",
] as const;

export const LEGACY_CATEGORY_SLUG_MAP: Record<string, string> = {
  bag: "bags",
  shoe: "shoes",
  top: "tops",
  "new-arrival": "new-arrivals",
};

// Shipping & delivery policy facts (from published terms & refund policy)
export const SHIPPING_PROCESSING_TIME =
  "Lagos home delivery is typically completed within 24–48 hours, excluding Sundays. Interstate deliveries within Nigeria take 3–5 working days after dispatch.";
export const DELIVERY_AREAS_AND_RATES_NOTE =
  "Delivery fees depend on the location and are shown at checkout before payment. Pickup is available at Berger Park with a ₦1,000 fee paid directly to the storekeeper on collection (non-refundable once collected). International delivery is available to Ghana, Benin Republic, Cotonou, and Abidjan with timelines varying by destination.";
export const RETURN_WINDOW =
  "Returns or exchanges are handled in accordance with our Refund Policy.";
