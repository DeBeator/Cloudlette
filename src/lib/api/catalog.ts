import {
  backendFetch,
  extractBackendError,
  safeParseJson,
  unwrapEnvelope,
} from "@/lib/api/backend";
import {
  deriveProductSlugs,
  mapBackendCategory,
  mapBackendProduct,
  type BackendCategory,
  type BackendProduct,
  type BackendProductVariant,
} from "@/lib/api/mappers";
import type { Category, Product } from "@/types";

async function fetchJsonList<T>(path: string): Promise<T[]> {
  const { response } = await backendFetch(path, { method: "GET", skipAuth: true });
  const body = await safeParseJson(response);

  const isEnvelopeFailure =
    typeof body === "object" &&
    body !== null &&
    "success" in body &&
    (body as { success?: unknown }).success === false;

  if (!response.ok || isEnvelopeFailure) {
    if (response.status === 404) return [];
    throw new Error(extractBackendError(body, response.status));
  }

  const unwrapped = unwrapEnvelope<unknown>(body);
  return Array.isArray(unwrapped) ? (unwrapped as T[]) : [];
}

export async function fetchRawCategories(): Promise<BackendCategory[]> {
  return fetchJsonList<BackendCategory>("/api/Category");
}

export async function getLiveCategories(): Promise<Category[]> {
  const raw = await fetchRawCategories();
  return raw.map(mapBackendCategory);
}

async function fetchVariantsSafe(productId: string): Promise<BackendProductVariant[]> {
  try {
    return await fetchJsonList<BackendProductVariant>(
      `/api/ProductVariant/product/${encodeURIComponent(productId)}`
    );
  } catch {
    return [];
  }
}

async function fetchImagesSafe(productId: string): Promise<unknown[]> {
  try {
    return await fetchJsonList<unknown>(
      `/api/ProductImage/product/${encodeURIComponent(productId)}`
    );
  } catch {
    return [];
  }
}

export async function getSitemapCatalog(): Promise<{
  categories: Category[];
  productSlugs: string[];
}> {
  const [rawCategories, rawProducts] = await Promise.all([
    fetchRawCategories(),
    fetchJsonList<BackendProduct>("/api/product"),
  ]);

  const activeProducts = rawProducts.filter((p) => p.isActive !== false);
  const slugById = deriveProductSlugs(activeProducts);

  return {
    categories: rawCategories.map(mapBackendCategory),
    productSlugs: activeProducts.map((p) => slugById.get(p.id) ?? p.id),
  };
}

export async function getLiveProducts(): Promise<Product[]> {
  const [rawCategories, rawProducts] = await Promise.all([
    fetchRawCategories(),
    fetchJsonList<BackendProduct>("/api/product"),
  ]);

  const activeProducts = rawProducts.filter((p) => p.isActive !== false);
  const categoriesById = new Map(rawCategories.map((c) => [c.id, c]));
  const slugById = deriveProductSlugs(activeProducts);

  // Stay strictly under Cloudflare Workers' 50-subrequest limit per invocation:
  // 2 base calls (Category, Product) leave at most 47 subrequests.
  const includeVariants = activeProducts.length <= 22;

  return Promise.all(
    activeProducts.map(async (product, idx) => {
      const [variants, images] = await Promise.all([
        includeVariants
          ? fetchVariantsSafe(product.id)
          : Promise.resolve<BackendProductVariant[]>([
              {
                id: product.id,
                productId: product.id,
                size: null,
                color: "Default",
                price: product.price ?? 0,
                stock: 1,
                sku: "",
                isActive: true,
              },
            ]),
        idx < 45 ? fetchImagesSafe(product.id) : Promise.resolve<unknown[]>([]),
      ]);
      const slug = slugById.get(product.id) ?? product.id;
      return mapBackendProduct(product, slug, categoriesById, variants, images);
    })
  );
}

export async function getLiveProductBySlug(slugOrId: string): Promise<Product | null> {
  const [rawCategories, rawProducts] = await Promise.all([
    fetchRawCategories(),
    fetchJsonList<BackendProduct>("/api/product"),
  ]);

  const activeProducts = rawProducts.filter((p) => p.isActive !== false);
  const categoriesById = new Map(rawCategories.map((c) => [c.id, c]));
  const slugById = deriveProductSlugs(activeProducts);

  const matched = activeProducts.find(
    (p) => slugById.get(p.id) === slugOrId || p.id === slugOrId
  );

  if (!matched) {
    return null;
  }

  const [{ response }, variants, images] = await Promise.all([
    backendFetch(`/api/product/${encodeURIComponent(matched.id)}`, {
      method: "GET",
      skipAuth: true,
    }),
    fetchVariantsSafe(matched.id),
    fetchImagesSafe(matched.id),
  ]);

  let detailProduct: BackendProduct = matched;
  if (response.ok) {
    const body = await safeParseJson(response);
    const unwrapped = unwrapEnvelope<BackendProduct | null>(body);
    if (unwrapped && typeof unwrapped === "object" && "id" in unwrapped) {
      detailProduct = unwrapped;
    }
  }

  if (detailProduct.isActive === false) {
    return null;
  }

  const slug = slugById.get(detailProduct.id) ?? detailProduct.id;
  return mapBackendProduct(detailProduct, slug, categoriesById, variants, images);
}
