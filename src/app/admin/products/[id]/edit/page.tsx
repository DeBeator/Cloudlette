"use client";

import { useState, useEffect, use, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import type { Product } from "@/types";
import { useToast } from "@/components/ui/toast";
import { FadeInSection } from "@/components/animations/FadeInSection";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ArrowLeft,
  Plus,
  Trash2,
  UploadCloud,
  AlertTriangle,
  Loader2,
  Save,
} from "lucide-react";

export const dynamic = "force-dynamic";

interface VariantInput {
  id: string;
  isNew?: boolean;
  color: string;
  size: string;
  price: string;
  stockQty: number;
  sku: string;
}

interface ImageEntry {
  id: string;
  url: string;
  isPrimary: boolean;
  displayOrder: number;
}

interface AdminCategoryOption {
  id: string;
  name: string;
}

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export default function EditProductPage(props: {
  params: Promise<{ id: string }>;
}) {
  const params = use(props.params);
  const router = useRouter();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [savingProduct, setSavingProduct] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletingProduct, setDeletingProduct] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);

  const [product, setProduct] = useState<Product | undefined>(undefined);
  const [categories, setCategories] = useState<AdminCategoryOption[]>([]);
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState<string>("bag");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [variants, setVariants] = useState<VariantInput[]>([]);
  const [imageEntries, setImageEntries] = useState<ImageEntry[]>([]);

  const loadLiveProduct = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/products/${params.id}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok || !data?.product) {
        setProduct(undefined);
        return;
      }

      const p = data.product;
      setProduct(p);
      setCategories(Array.isArray(data.categories) ? data.categories : []);
      setName(p.name || "");
      setCategoryId(p.categoryId || data.categories?.[0]?.id || "");
      setDescription(p.description || "");
      setPrice(String(p.price ?? 0));
      setCostPrice(String(p.costPrice ?? 0));
      setIsActive(p.isActive !== false);
      setImageEntries(Array.isArray(p.imageEntries) ? p.imageEntries : []);
      setVariants(
        Array.isArray(p.variants)
          ? p.variants.map((v: { id: string; color: string; size: string | null; price: number; stockQty: number; sku: string }) => ({
              id: v.id,
              color: v.color,
              size: v.size || "",
              price: String(v.price ?? p.price ?? 0),
              stockQty: v.stockQty ?? 0,
              sku: v.sku || "",
            }))
          : []
      );
    } catch (err: unknown) {
      showToast(
        "Load Failed",
        err instanceof Error ? err.message : "Unable to load product"
      );
    } finally {
      setLoading(false);
    }
  }, [params.id, showToast]);

  useEffect(() => {
    void loadLiveProduct();
  }, [loadLiveProduct]);

  const handleAddVariant = () => {
    const nextId = `new-${Date.now()}`;
    setVariants((prev) => [
      ...prev,
      {
        id: nextId,
        isNew: true,
        color: "",
        size: "",
        price: price || "0",
        stockQty: 5,
        sku: "",
      },
    ]);
  };

  const handleVariantChange = (
    id: string,
    field: keyof VariantInput,
    value: string | number
  ) => {
    setVariants((prev) =>
      prev.map((v) => (v.id === id ? { ...v, [field]: value } : v))
    );
  };

  const handleSaveVariant = async (v: VariantInput) => {
    try {
      const url = v.isNew
        ? "/api/admin/variants"
        : `/api/admin/variants/${v.id}`;
      const method = v.isNew ? "POST" : "PUT";
      const body = v.isNew
        ? {
            productId: params.id,
            size: v.size.trim() || null,
            color: v.color.trim(),
            price: Number(v.price || price || 0),
            stock: Number(v.stockQty),
            sku: v.sku.trim(),
          }
        : {
            id: v.id,
            size: v.size.trim() || null,
            color: v.color.trim(),
            price: Number(v.price || price || 0),
            stock: Number(v.stockQty),
            sku: v.sku.trim(),
          };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to save variant");
      }
      showToast("Variant Saved", `${v.color} variant saved.`);
      await loadLiveProduct();
    } catch (err: unknown) {
      showToast(
        "Variant Error",
        err instanceof Error ? err.message : "Unable to save variant"
      );
    }
  };

  const handleRemoveVariant = async (v: VariantInput) => {
    if (v.isNew) {
      setVariants((prev) => prev.filter((item) => item.id !== v.id));
      return;
    }

    try {
      const res = await fetch(`/api/admin/variants/${v.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to delete variant");
      }
      showToast("Variant Deleted", `${v.color} variant removed.`);
      await loadLiveProduct();
    } catch (err: unknown) {
      showToast(
        "Delete Variant Failed",
        err instanceof Error ? err.message : "Unable to delete variant"
      );
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (files.length === 0) return;

    const valid: File[] = [];
    for (const file of files) {
      if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
        showToast("Invalid File Type", `${file.name} must be JPEG, PNG, or WebP.`);
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        showToast("File Too Large", `${file.name} exceeds the 5 MB limit.`);
        continue;
      }
      valid.push(file);
    }
    if (valid.length === 0) return;

    setUploadingImages(true);
    try {
      for (let i = 0; i < valid.length; i++) {
        const formData = new FormData();
        formData.append("file", valid[i]);
        formData.append(
          "isPrimary",
          String(imageEntries.length === 0 && i === 0)
        );
        formData.append("displayOrder", String(imageEntries.length + i));
        const res = await fetch(`/api/admin/products/${params.id}/images`, {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || `Failed to upload ${valid[i].name}`);
        }
      }
      showToast("Images Uploaded", "Product images updated.");
      await loadLiveProduct();
    } catch (err: unknown) {
      showToast(
        "Upload Failed",
        err instanceof Error ? err.message : "Unable to upload image"
      );
    } finally {
      setUploadingImages(false);
    }
  };

  const handleDeleteImage = async (imageId: string) => {
    try {
      const res = await fetch(
        `/api/admin/products/${params.id}/images/${imageId}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to delete image");
      }
      showToast("Image Deleted", "Product image removed.");
      await loadLiveProduct();
    } catch (err: unknown) {
      showToast(
        "Delete Failed",
        err instanceof Error ? err.message : "Unable to delete image"
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim() || !price) {
      showToast("Validation Error", "Product name and price are required.");
      return;
    }

    setSavingProduct(true);
    try {
      const res = await fetch(`/api/admin/products/${params.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: params.id,
          categoryId,
          name: name.trim(),
          description: description.trim(),
          price: Number(price),
          costPrice: Number(costPrice || 0),
          isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to update product");
      }

      // Also save all variants so quantity/price edits persist when clicking Save Changes
      for (const v of variants) {
        const vUrl = v.isNew
          ? "/api/admin/variants"
          : `/api/admin/variants/${v.id}`;
        const vMethod = v.isNew ? "POST" : "PUT";
        const vBody = v.isNew
          ? {
              productId: params.id,
              size: v.size.trim() || null,
              color: v.color.trim() || "Default",
              price: Number(v.price || price || 0),
              costPrice: Number(costPrice || 0),
              stock: Number(v.stockQty),
              sku: v.sku.trim(),
            }
          : {
              id: v.id,
              size: v.size.trim() || null,
              color: v.color.trim() || "Default",
              price: Number(v.price || price || 0),
              costPrice: Number(costPrice || 0),
              stock: Number(v.stockQty),
              sku: v.sku.trim(),
            };
        const vRes = await fetch(vUrl, {
          method: vMethod,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(vBody),
        });
        const vData = await vRes.json().catch(() => ({}));
        if (!vRes.ok) {
          throw new Error(vData?.error || `Failed to save variant ${v.color || v.sku}`);
        }
      }

      showToast("Product Updated", `"${name.trim()}" and variants saved.`);
      await loadLiveProduct();
      router.refresh();
    } catch (err: unknown) {
      showToast(
        "Update Failed",
        err instanceof Error ? err.message : "Unable to update product"
      );
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async () => {
    setDeletingProduct(true);
    try {
      const res = await fetch(`/api/admin/products/${params.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to delete product");
      }
      showToast("Product Deleted", `"${name}" has been deleted.`);
      router.push("/admin/products");
    } catch (err: unknown) {
      showToast(
        "Delete Failed",
        err instanceof Error ? err.message : "Unable to delete product"
      );
      setDeletingProduct(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-gold" />
      </div>
    );
  }

  if (!product) {
    return (
      <FadeInSection className="max-w-4xl mx-auto px-4 py-20 text-center">
        <div className="bg-white rounded-3xl p-10 border border-blush/60 shadow-sm max-w-md mx-auto space-y-4">
          <AlertTriangle className="h-12 w-12 text-gold mx-auto" />
          <h1 className="font-heading text-2xl font-normal text-dark">Product Not Found</h1>
          <p className="text-xs text-dark-muted font-light">
            The requested product ID could not be loaded for editing.
          </p>
          <Button asChild variant="goldOutline" className="rounded-full px-6 text-xs uppercase tracking-wider">
            <Link href="/admin/products" className="inline-flex items-center space-x-2">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Products</span>
            </Link>
          </Button>
        </div>
      </FadeInSection>
    );
  }

  return (
    <FadeInSection className="max-w-4xl mx-auto space-y-6">
      <div>
        <Link
          href="/admin/products"
          className="inline-flex items-center text-xs font-semibold uppercase tracking-wider text-dark-muted hover:text-gold transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5 mr-1" />
          Back to Products Catalog
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-gold-hover block">
            EDIT ITEM #{product.id}
          </span>
          <h1 className="font-heading text-3xl font-normal text-dark">
            Edit Product
          </h1>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => setConfirmDeleteOpen(true)}
          className="rounded-full border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold px-4"
        >
          <Trash2 className="w-3.5 h-3.5 mr-1.5" />
          Delete Product
        </Button>
      </div>

      {confirmDeleteOpen && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs font-medium text-rose-900">
            Delete &ldquo;{name}&rdquo;? This cannot be undone.
          </p>
          <div className="flex items-center space-x-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setConfirmDeleteOpen(false)}
              className="rounded-full text-xs"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={deletingProduct}
              onClick={handleDeleteProduct}
              className="rounded-full bg-rose-600 text-white hover:bg-rose-700 text-xs"
            >
              {deletingProduct ? "Deleting..." : "Confirm Delete"}
            </Button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-blush/60 shadow-xs space-y-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-dark block">
                Product Name *
              </label>
              <Input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="bg-white border-blush/60 focus:border-gold rounded-xl py-3 px-4 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-dark block">
                Category *
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full bg-white border border-blush/60 rounded-xl px-4 py-3 text-sm text-dark font-medium focus:outline-none focus:border-gold cursor-pointer"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-dark block">
                Price (₦) *
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-dark font-bold font-mono text-sm">
                  ₦
                </span>
                <Input
                  type="number"
                  required
                  min="0"
                  value={price}
                  onChange={(e) => {
                    const nextPrice = e.target.value;
                    setVariants((prev) =>
                      prev.map((v) =>
                        v.price === price || v.price === ""
                          ? { ...v, price: nextPrice }
                          : v
                      )
                    );
                    setPrice(nextPrice);
                  }}
                  className="pl-10 pr-4 bg-white border-blush/60 focus:border-gold rounded-xl py-3 text-sm font-mono"
                />
              </div>
              {variants.length > 0 && (
                <p className="text-[11px] text-dark-muted">
                  This product has variants — update each variant&apos;s price
                  below to change the storefront price.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-dark block">
                Cost Price (₦)
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-dark font-bold font-mono text-sm">
                  ₦
                </span>
                <Input
                  type="number"
                  min="0"
                  value={costPrice}
                  onChange={(e) => setCostPrice(e.target.value)}
                  className="pl-10 pr-4 bg-white border-blush/60 focus:border-gold rounded-xl py-3 text-sm font-mono"
                />
              </div>
              {price && (
                <p className="text-xs text-dark-muted">
                  Profit per item: ₦
                  {Math.max(0, Number(price || 0) - Number(costPrice || 0)).toLocaleString()}
                </p>
              )}
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-dark block">
                Description
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-white border border-blush/60 rounded-xl p-4 text-sm text-dark focus:outline-none focus:border-gold resize-none"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-dark block">
                Catalog Status
              </label>
              <div className="flex items-center space-x-3">
                <button
                  type="button"
                  onClick={() => setIsActive(true)}
                  className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all ${
                    isActive
                      ? "bg-gold text-cream shadow-xs"
                      : "bg-cream-light text-dark-muted border border-blush/60"
                  }`}
                >
                  Active
                </button>
                <button
                  type="button"
                  onClick={() => setIsActive(false)}
                  className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all ${
                    !isActive
                      ? "bg-neutral-800 text-white shadow-xs"
                      : "bg-cream-light text-dark-muted border border-blush/60"
                  }`}
                >
                  Inactive
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={savingProduct}
              className="rounded-full bg-gold hover:bg-gold-hover text-cream font-semibold text-xs uppercase tracking-wider px-8 py-3 shadow-md"
            >
              {savingProduct ? "Saving..." : "Save Product Details"}
            </Button>
          </div>
        </form>

        {/* Product Images */}
        <div className="space-y-4 border-t border-blush/40 pt-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-heading text-lg font-normal text-dark">
                Product Photography
              </h3>
              <p className="text-xs text-dark-muted font-light">
                JPEG, PNG, or WEBP up to 5MB each
              </p>
            </div>
            <label className="inline-flex items-center space-x-2 px-4 py-2 rounded-full border border-gold text-xs font-semibold text-dark cursor-pointer hover:bg-gold/10">
              <UploadCloud className="w-4 h-4" />
              <span>{uploadingImages ? "Uploading..." : "Upload Images"}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                disabled={uploadingImages}
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
          </div>

          {imageEntries.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {imageEntries.map((img) => (
                <div
                  key={img.id}
                  className="relative aspect-square rounded-2xl overflow-hidden border border-blush/60 bg-cream-light"
                >
                  <Image src={img.url} alt={name} fill className="object-cover" />
                  {img.isPrimary && (
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-gold text-cream text-[10px] font-bold uppercase">
                      Primary
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteImage(img.id)}
                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 text-rose-600 flex items-center justify-center shadow-sm hover:bg-rose-50"
                    title="Delete image"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Variants Section */}
        <div className="space-y-4 border-t border-blush/40 pt-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-heading text-lg font-normal text-dark">
                Product Variants
              </h3>
              <p className="text-xs text-dark-muted font-light">
                Add, edit, or delete variants for this product
              </p>
            </div>
            <Button
              type="button"
              variant="goldOutline"
              size="sm"
              onClick={handleAddVariant}
              className="rounded-full text-xs font-semibold px-4"
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              Add Variant
            </Button>
          </div>

          {variants.length === 0 ? (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
              This product has no variants yet. Add at least one variant so customers can purchase it.
            </div>
          ) : (
            <div className="space-y-3">
              {variants.map((v, index) => (
                <div
                  key={v.id}
                  className="p-4 bg-cream-light/40 border border-blush/50 rounded-2xl grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                >
                  <div className="sm:col-span-1 text-xs font-bold text-dark-muted">
                    #{index + 1}
                  </div>
                  <div className="sm:col-span-3">
                    <Input
                      type="text"
                      placeholder="Color"
                      value={v.color}
                      onChange={(e) => handleVariantChange(v.id, "color", e.target.value)}
                      className="bg-white border-blush/60 text-xs py-2"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Input
                      type="text"
                      placeholder="Size"
                      value={v.size}
                      onChange={(e) => handleVariantChange(v.id, "size", e.target.value)}
                      className="bg-white border-blush/60 text-xs py-2"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Input
                      type="number"
                      min="0"
                      placeholder="Price"
                      value={v.price}
                      onChange={(e) => handleVariantChange(v.id, "price", e.target.value)}
                      className="bg-white border-blush/60 text-xs py-2 font-mono"
                    />
                  </div>
                  <div className="sm:col-span-1">
                    <Input
                      type="number"
                      min="0"
                      placeholder="Stock"
                      value={v.stockQty}
                      onChange={(e) =>
                        handleVariantChange(
                          v.id,
                          "stockQty",
                          parseInt(e.target.value, 10) || 0
                        )
                      }
                      className="bg-white border-blush/60 text-xs py-2 font-mono"
                    />
                  </div>
                  <div className="sm:col-span-1">
                    <Input
                      type="text"
                      placeholder="SKU"
                      value={v.sku}
                      onChange={(e) => handleVariantChange(v.id, "sku", e.target.value)}
                      className="bg-white border-blush/60 text-xs py-2"
                    />
                  </div>
                  <div className="sm:col-span-2 flex items-center justify-end space-x-1">
                    <button
                      type="button"
                      onClick={() => handleSaveVariant(v)}
                      className="p-2 text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors"
                      title="Save variant"
                    >
                      <Save className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveVariant(v)}
                      className="p-2 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors"
                      title="Delete variant"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </FadeInSection>
  );
}
