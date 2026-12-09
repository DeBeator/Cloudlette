import { getColorHex } from "@/lib/mock-data";
import type { Category, Product, ProductVariant } from "@/types";

export interface BackendCategory {
  id: string;
  name: string;
  description?: string | null;
}

export interface BackendProduct {
  id: string;
  categoryId?: string | null;
  name: string;
  description?: string | null;
  price?: number | null;
  isActive?: boolean | null;
}

export interface BackendProductVariant {
  id: string;
  productId: string;
  size?: string | null;
  color?: string | null;
  price?: number | null;
  stock?: number | null;
  sku?: string | null;
  isActive?: boolean | null;
}

export interface BackendProductImage {
  id?: string;
  productId?: string;
  url?: string | null;
  imageUrl?: string | null;
  src?: string | null;
  sortOrder?: number | null;
  isPrimary?: boolean | null;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function toInternalCategoryKey(categoryName: string): string {
  const slug = slugify(categoryName);
  switch (slug) {
    case "bags":
    case "bag":
      return "bag";
    case "shoes":
    case "shoe":
      return "shoe";
    case "tops":
    case "top":
      return "top";
    case "new-arrivals":
    case "new-arrival":
      return "new-arrival";
    case "fast-selling":
      return "fast-selling";
    default:
      return slug;
  }
}

export function mapBackendCategory(cat: BackendCategory): Category {
  return {
    id: cat.id,
    slug: slugify(cat.name),
    name: cat.name,
    description: cat.description ?? "",
  };
}

export function deriveProductSlugs(products: BackendProduct[]): Map<string, string> {
  const counts = new Map<string, number>();
  for (const product of products) {
    const base = slugify(product.name) || "product";
    counts.set(base, (counts.get(base) ?? 0) + 1);
  }

  const slugById = new Map<string, string>();
  const used = new Set<string>();

  for (const product of products) {
    const base = slugify(product.name) || "product";
    let candidate = (counts.get(base) ?? 0) > 1
      ? `${base}-${product.id.slice(0, 6).toLowerCase()}`
      : base;

    if (used.has(candidate)) {
      candidate = `${base}-${product.id.slice(0, 8).toLowerCase()}`;
    }

    used.add(candidate);
    slugById.set(product.id, candidate);
  }

  return slugById;
}

export function mapBackendVariant(
  variant: BackendProductVariant,
  fallbackPrice: number
): ProductVariant {
  const color = variant.color?.trim() || "Default";
  return {
    id: variant.id,
    productId: variant.productId,
    color,
    colorHex: getColorHex(color),
    size: variant.size?.trim() ? variant.size.trim() : null,
    price: typeof variant.price === "number" ? variant.price : fallbackPrice,
    stockQty: typeof variant.stock === "number" ? variant.stock : 0,
    sku: variant.sku ?? "",
    // ASSUMED: Backend ProductVariant may omit isActive; default to true when omitted.
    isActive: variant.isActive ?? true,
  };
}

// ASSUMED: Backend ProductImage items use url, imageUrl, or src (or are raw URL strings), with optional isPrimary and sortOrder.
export function mapBackendImages(images: unknown[]): string[] {
  if (!Array.isArray(images)) return [];

  const normalized = images
    .map((item, idx) => {
      if (typeof item === "string") {
        return { url: item, isPrimary: idx === 0, sortOrder: idx };
      }
      if (typeof item === "object" && item !== null) {
        const record = item as BackendProductImage;
        const url = record.url || record.imageUrl || record.src || "";
        return {
          url: typeof url === "string" ? url : "",
          isPrimary: Boolean(record.isPrimary),
          sortOrder: typeof record.sortOrder === "number" ? record.sortOrder : idx,
        };
      }
      return { url: "", isPrimary: false, sortOrder: idx };
    })
    .filter((entry) => entry.url.trim().length > 0);

  normalized.sort((a, b) => {
    if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
    return a.sortOrder - b.sortOrder;
  });

  return normalized.map((entry) => entry.url);
}

export function mapBackendProduct(
  product: BackendProduct,
  slug: string,
  categoriesById: Map<string, BackendCategory>,
  variants: BackendProductVariant[],
  images: unknown[]
): Product {
  const categoryObj = product.categoryId ? categoriesById.get(product.categoryId) : undefined;
  const categoryKey = categoryObj ? toInternalCategoryKey(categoryObj.name) : "bag";

  const basePrice = typeof product.price === "number" ? product.price : 0;
  const mappedVariants = variants.map((v) => mapBackendVariant(v, basePrice));
  const variantPrice = mappedVariants.find((v) => v.price > 0)?.price;
  const resolvedPrice = variantPrice ?? basePrice;

  const tags: string[] = [];
  if (categoryKey === "new-arrival") tags.push("new-arrival");
  if (categoryKey === "fast-selling") tags.push("fast-selling");

  return {
    id: product.id,
    slug,
    name: product.name,
    description: product.description ?? "",
    price: resolvedPrice,
    category: categoryKey,
    images: mapBackendImages(images),
    variants: mappedVariants,
    isNew: categoryKey === "new-arrival",
    isBestSeller: categoryKey === "fast-selling",
    sku: mappedVariants[0]?.sku || undefined,
    tags,
  };
}
