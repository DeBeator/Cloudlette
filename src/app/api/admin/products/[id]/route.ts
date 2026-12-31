import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/api/admin-auth";
import { proxyAdminRequest } from "@/lib/api/admin-proxy";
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
  mapBackendProduct,
  slugify,
  type BackendCategory,
  type BackendProduct,
  type BackendProductImage,
  type BackendProductVariant,
} from "@/lib/api/mappers";

async function fetchList<T>(path: string): Promise<T[]> {
  try {
    const { response } = await backendFetch(path, {
      method: "GET",
      skipAuth: true,
    });
    if (!response.ok) return [];
    const body = await safeParseJson(response);
    const unwrapped = unwrapEnvelope<unknown>(body);
    return Array.isArray(unwrapped) ? (unwrapped as T[]) : [];
  } catch {
    return [];
  }
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const tokenOverride = auth.refreshedTokens?.accessToken;
    const [prodRes, categories, variants, rawImages] = await Promise.all([
      backendFetch(`/api/Product/admin/${encodeURIComponent(id)}`, {
        method: "GET",
        accessTokenOverride: tokenOverride,
      }),
      fetchList<BackendCategory>("/api/Category"),
      fetchList<BackendProductVariant>(
        `/api/ProductVariant/product/${encodeURIComponent(id)}`
      ),
      fetchList<BackendProductImage>(
        `/api/ProductImage/product/${encodeURIComponent(id)}`
      ),
    ]);

    const prodBody = await safeParseJson(prodRes.response);
    if (!prodRes.response.ok) {
      return NextResponse.json(
        { error: extractBackendError(prodBody, prodRes.response.status) },
        { status: prodRes.response.status }
      );
    }

    const rawProduct = unwrapEnvelope<BackendProduct | null>(prodBody);
    if (!rawProduct || !rawProduct.id) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const categoriesById = new Map(categories.map((c) => [c.id, c]));
    const mapped = mapBackendProduct(
      rawProduct,
      slugify(rawProduct.name) || rawProduct.id,
      categoriesById,
      variants,
      rawImages
    );

    const imageEntries = rawImages
      .map((img, idx) => ({
        id: img.id || `img-${idx}`,
        url: img.url || img.imageUrl || img.src || "",
        isPrimary: Boolean(img.isPrimary),
        displayOrder: typeof img.sortOrder === "number" ? img.sortOrder : idx,
      }))
      .filter((img) => img.url.length > 0);

    const res = NextResponse.json(
      {
        product: {
          ...mapped,
          categoryId: rawProduct.categoryId ?? "",
          costPrice: (() => {
            const rec = rawProduct as unknown as Record<string, unknown>;
            const vRec = variants[0] as unknown as Record<string, unknown> | undefined;
            const raw = rec.costPrice ?? rec.cost_price ?? vRec?.costPrice ?? vRec?.cost_price;
            const n = typeof raw === "number" ? raw : Number(raw);
            return Number.isFinite(n) ? n : 0;
          })(),
          isActive: rawProduct.isActive ?? true,
          imageEntries,
        },
        categories,
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
    const tokens = prodRes.refreshedTokens ?? auth.refreshedTokens;
    if (tokens?.accessToken) {
      setAuthCookies(res, {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      });
    }
    return res;
  } catch {
    return NextResponse.json(
      { error: "Unable to load product" },
      { status: 503 }
    );
  }
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const { id } = await context.params;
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

  const res = await proxyAdminRequest(
    `/api/Product/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      body: JSON.stringify({
        id,
        categoryId,
        name: nameRes.value,
        description: descRes.value,
        price: priceRes.value,
        costPrice: costPriceRes.value,
        isActive: Boolean(body.isActive ?? true),
      }),
    },
    request
  );
  if (res.ok) {
    revalidatePath("/", "layout");
  }
  return res;
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const res = await proxyAdminRequest(
    `/api/Product/${encodeURIComponent(id)}`,
    { method: "DELETE" },
    request
  );
  if (res.ok) {
    revalidatePath("/", "layout");
  }
  return res;
}
