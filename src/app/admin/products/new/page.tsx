"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { USE_MOCK } from "@/api/config";
import { useToast } from "@/components/ui/toast";
import { FadeInSection } from "@/components/animations/FadeInSection";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Plus, Trash2, UploadCloud, Loader2 } from "lucide-react";

export const dynamic = "force-dynamic";

interface VariantInput {
  id: string;
  color: string;
  size: string;
  price: string;
  stockQty: number;
  sku: string;
}

interface AdminCategoryOption {
  id: string;
  name: string;
}

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export default function AddProductPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [name, setName] = useState("");
  const [category, setCategory] = useState<string>("bag");
  const [categories, setCategories] = useState<AdminCategoryOption[]>([]);
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [variants, setVariants] = useState<VariantInput[]>([
    { id: "var-1", color: "Tan Brown", size: "", price: "", stockQty: 5, sku: "" },
  ]);

  useEffect(() => {
    if (USE_MOCK) return;
    fetch("/api/admin/categories")
      .then((res) => res.json())
      .then((payload) => {
        const list = Array.isArray(payload?.data) ? payload.data : [];
        setCategories(list);
        if (list.length > 0) {
          setCategory(list[0].id);
        }
      })
      .catch(() => null);
  }, []);

  const handleAddVariant = () => {
    const nextId = `var-${Date.now()}-${variants.length + 1}`;
    setVariants((prev) => [
      ...prev,
      { id: nextId, color: "", size: "", price: price || "", stockQty: 5, sku: "" },
    ]);
  };

  const handleRemoveVariant = (id: string) => {
    if (USE_MOCK && variants.length <= 1) {
      showToast("Validation Warning", "At least one product variant is required.");
      return;
    }
    setVariants((prev) => prev.filter((v) => v.id !== id));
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

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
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
    setSelectedFiles((prev) => [...prev, ...valid]);
    e.target.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim() || !price) {
      showToast("Validation Error", "Product name and price are required.");
      return;
    }

    if (USE_MOCK) {
      showToast(
        "Preview form submitted",
        "No product was created. Persistence requires the administrative API."
      );
      router.push("/admin/products");
      return;
    }

    setSaving(true);
    try {
      const createRes = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId: category,
          name: name.trim(),
          description: description.trim(),
          price: Number(price),
        }),
      });
      const createData = await createRes.json();
      if (!createRes.ok) {
        throw new Error(createData?.error || "Failed to create product");
      }

      const created = createData?.data;
      // ASSUMED: POST /api/Product returns either the product id string or an object with id/productId.
      const productId =
        typeof created === "string"
          ? created
          : created?.id || created?.productId || "";

      if (productId) {
        for (const v of variants) {
          if (!v.color.trim()) continue;
          const varRes = await fetch("/api/admin/variants", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              productId,
              size: v.size.trim() || null,
              color: v.color.trim(),
              price: Number(v.price || price),
              stock: Number(v.stockQty),
              sku: v.sku.trim() || `CLD-${Date.now().toString().slice(-4)}`,
            }),
          });
          if (!varRes.ok) {
            const varErr = await varRes.json().catch(() => null);
            showToast(
              "Variant Warning",
              varErr?.error || "A variant could not be saved."
            );
          }
        }

        for (let i = 0; i < selectedFiles.length; i++) {
          const formData = new FormData();
          formData.append("file", selectedFiles[i]);
          formData.append("isPrimary", String(i === 0));
          formData.append("displayOrder", String(i));
          const imgRes = await fetch(`/api/admin/products/${productId}/images`, {
            method: "POST",
            body: formData,
          });
          if (!imgRes.ok) {
            const imgErr = await imgRes.json().catch(() => null);
            showToast(
              "Image Upload Warning",
              imgErr?.error || `Failed to upload ${selectedFiles[i].name}`
            );
          }
        }
      }

      showToast("Product Created", `"${name.trim()}" has been created.`);
      router.push("/admin/products");
    } catch (err: unknown) {
      showToast(
        "Create Failed",
        err instanceof Error ? err.message : "Unable to create product"
      );
    } finally {
      setSaving(false);
    }
  };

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

      <div>
        <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-gold-hover block">
          NEW CATALOG ITEM
        </span>
        <h1 className="font-heading text-3xl font-normal text-dark">
          Add New Product
        </h1>
      </div>

      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-blush/60 shadow-xs">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-dark block">
                Product Name *
              </label>
              <Input
                type="text"
                required
                placeholder="e.g. Aurelia Structured Leather Tote"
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
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-white border border-blush/60 rounded-xl px-4 py-3 text-sm text-dark font-medium focus:outline-none focus:border-gold cursor-pointer"
              >
                {USE_MOCK ? (
                  <>
                    <option value="bag">Bag</option>
                    <option value="shoe">Shoe</option>
                    <option value="top">Top</option>
                  </>
                ) : categories.length > 0 ? (
                  categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))
                ) : (
                  <option value="">Loading categories...</option>
                )}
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
                  placeholder="68000"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="pl-9 bg-white border-blush/60 focus:border-gold rounded-xl py-3 px-4 text-sm font-mono"
                />
              </div>
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-dark block">
                Description
              </label>
              <textarea
                rows={4}
                placeholder="Crafted from full-grain Italian leather..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-white border border-blush/60 rounded-xl p-4 text-sm text-dark focus:outline-none focus:border-gold resize-none"
              />
            </div>

            {USE_MOCK && (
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
                        ? "bg-gold text-dark shadow-xs"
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
            )}
          </div>

          <div className="space-y-3 border-t border-blush/40 pt-6">
            <label className="text-xs font-semibold uppercase tracking-wider text-dark block">
              Product Photography
            </label>
            <label className="block border-2 border-dashed border-blush rounded-3xl p-8 text-center bg-cream-light/30 hover:bg-cream-light/60 transition-colors cursor-pointer space-y-3">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleFileSelect}
                className="hidden"
              />
              <div className="w-12 h-12 rounded-full bg-cream border border-blush/60 flex items-center justify-center mx-auto text-gold">
                <UploadCloud className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold text-dark">
                  Click to browse product images (first image becomes primary)
                </p>
                <p className="text-[11px] text-dark-muted font-light">
                  JPEG, PNG, or WEBP up to 5MB each
                </p>
              </div>
            </label>
            {selectedFiles.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {selectedFiles.map((f, idx) => (
                  <div
                    key={`${f.name}-${idx}`}
                    className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-cream border border-blush/60 text-xs"
                  >
                    <span>
                      {idx === 0 ? "★ " : ""}
                      {f.name}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedFiles((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-rose-600 font-bold"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-4 border-t border-blush/40 pt-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-heading text-lg font-normal text-dark">
                  Product Variants
                </h3>
                <p className="text-xs text-dark-muted font-light">
                  Manage colors, sizes, pricing, SKU, and stock inventory count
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

            <div className="space-y-3">
              {variants.map((v, index) => (
                <div
                  key={v.id}
                  className="p-4 bg-cream-light/40 border border-blush/50 rounded-2xl grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
                >
                  <div className="sm:col-span-1 text-xs font-bold text-dark-muted">
                    #{index + 1}
                  </div>
                  <div className="sm:col-span-3">
                    <Input
                      type="text"
                      placeholder="Color (e.g. Tan Brown)"
                      value={v.color}
                      onChange={(e) => handleVariantChange(v.id, "color", e.target.value)}
                      className="bg-white border-blush/60 text-xs py-2"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Input
                      type="text"
                      placeholder="Size (optional)"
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
                  <div className="sm:col-span-2">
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
                  <div className="sm:col-span-1 text-right">
                    <button
                      type="button"
                      onClick={() => handleRemoveVariant(v.id)}
                      className="p-2 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors"
                      title="Remove variant"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 flex items-center justify-end space-x-4 border-t border-blush/40">
            <Button
              asChild
              variant="outline"
              className="rounded-full text-xs font-semibold px-6 py-3"
            >
              <Link href="/admin/products">Cancel</Link>
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="rounded-full bg-gold hover:bg-gold-hover text-dark font-semibold text-xs uppercase tracking-wider px-8 py-3 shadow-md"
            >
              {saving ? (
                <span className="inline-flex items-center space-x-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving...</span>
                </span>
              ) : (
                "Save Product"
              )}
            </Button>
          </div>
        </form>
      </div>
    </FadeInSection>
  );
}
