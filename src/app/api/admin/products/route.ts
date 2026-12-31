import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/admin-auth";
import { proxyAdminRequest, runWithConcurrency } from "@/lib/api/admin-proxy";
import {
  backendFetch,
  extractBackendError,
  readJsonBody,
  safeParseJson,
  setAuthCookies,
  unwrapEnvelope,
} from "@/lib/api/backend";
import { validateBoundedText, validatePrice } from "@/lib/validation";
import {
  deriveProductSlugs,
  mapBackendProduct,
  type BackendCategory,
  type BackendProduct,
  type BackendProductVariant,
} from "@/lib/api/mappers";

async function fetchList<T>(path: string): Promise<T[]> {
  const { response } = await backendFetch(path, { method: "GET" });
  if (!response.ok) return [];
  const body = await safeParseJson(response);
  const unwrapped = unwrapEnvelope<unknown>(body);
  return Array.isArray(unwrapped) ? (unwrapped as T[]) : [];
}

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const tokenOverride = auth.refreshedTokens?.accessToken;
    const [categoriesRes, productsRes] = await Promise.all([
      backendFetch("/api/Category", { method: "GET", accessTokenOverride: tokenOverride }),
      backendFetch("/api/Product", { method: "GET", accessTokenOverride: tokenOverride }),
    ]);

    const catBody = await safeParseJson(categoriesRes.response);
    const prodBody = await safeParseJson(productsRes.response);

    if (!productsRes.response.ok) {
      return NextResponse.json(
        { error: extractBackendError(prodBody, productsRes.response.status) },
        { status: productsRes.response.status }
      );
    }

    const rawCategories = unwrapEnvelope<unknown>(catBody);
    const categories: BackendCategory[] = Array.isArray(rawCategories)
      ? (rawCategories as BackendCategory[])
      : [];
    const rawProducts = unwrapEnvelope<unknown>(prodBody);
    const productsList: BackendProduct[] = Array.isArray(rawProducts)
      ? (rawProducts as BackendProduct[])
      : [];

    const categoriesById = new Map(categories.map((c) => [c.id, c]));
    const slugById = deriveProductSlugs(productsList);

    const mapped = await runWithConcurrency(productsList, 6, async (product) => {
      const [variants, images] = await Promise.all([
        fetchList<BackendProductVariant>(
          `/api/ProductVariant/product/${encodeURIComponent(product.id)}`
        ),
        fetchList<unknown>(
          `/api/ProductImage/product/${encodeURIComponent(product.id)}`
        ),
      ]);
      const slug = slugById.get(product.id) ?? product.id;
      const baseMapped = mapBackendProduct(
        product,
        slug,
        categoriesById,
        variants,
        images
      );
      return {
        ...baseMapped,
        categoryId: product.categoryId ?? "",
        categoryName: product.categoryId
          ? categoriesById.get(product.categoryId)?.name ?? baseMapped.category
          : baseMapped.category,
        isActive: product.isActive ?? true,
      };
    });

    const res = NextResponse.json({ products: mapped, categories }, { status: 200 });
    const tokens =
      productsRes.refreshedTokens ??
      categoriesRes.refreshedTokens ??
      auth.refreshedTokens;
    if (tokens?.accessToken) {
      setAuthCookies(res, {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      });
    }
    return res;
  } catch {
    return NextResponse.json(
      { error: "Unable to load admin products" },
      { status: 503 }
    );
  }
}

export async function POST(request: Request) {
  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const body =
    typeof parsed.data === "object" && parsed.data !== null
      ? (parsed.data as Record<string, unknown>)
      : {};

  const nameRes = validateBoundedText(body.name, "Product name", 1, 120);
  if (!nameRes.ok) {
    return NextResponse.json(
      { error: nameRes.error, fieldErrors: { name: nameRes.error } },
      { status: 400 }
    );
  }
  const descRes = validateBoundedText(body.description ?? "", "Description", 0, 2000);
  if (!descRes.ok) {
    return NextResponse.json(
      { error: descRes.error, fieldErrors: { description: descRes.error } },
      { status: 400 }
    );
  }
  const priceRes = validatePrice(body.price);
  if (!priceRes.ok) {
    return NextResponse.json(
      { error: priceRes.error, fieldErrors: { price: priceRes.error } },
      { status: 400 }
    );
  }
  const costPriceRes = validatePrice(body.costPrice ?? 0);
  if (!costPriceRes.ok) {
    return NextResponse.json(
      { error: costPriceRes.error, fieldErrors: { costPrice: costPriceRes.error } },
      { status: 400 }
    );
  }
  const categoryId = typeof body.categoryId === "string" ? body.categoryId.trim() : "";
  if (!categoryId) {
    return NextResponse.json(
      { error: "Category is required.", fieldErrors: { categoryId: "Category is required." } },
      { status: 400 }
    );
  }

  return proxyAdminRequest(
    "/api/Product",
    {
      method: "POST",
      body: JSON.stringify({
        categoryId,
        name: nameRes.value,
        description: descRes.value,
        price: priceRes.value,
        costPrice: costPriceRes.value,
      }),
    },
    request
  );
}
