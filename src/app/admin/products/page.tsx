"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { formatPrice } from "@/lib/format";
import type { Product } from "@/types";
import { useToast } from "@/components/ui/toast";
import { FadeInSection } from "@/components/animations/FadeInSection";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search, Edit2, Trash2, AlertTriangle, X, ShoppingBag } from "lucide-react";

export const dynamic = "force-dynamic";

// TODO: replace with GET /api/products (admin)

interface AdminProductItem extends Product {
  isActive?: boolean;
  categoryId?: string;
  categoryName?: string;
}

interface AdminCategory {
  id: string;
  name: string;
}

export default function AdminProductsPage() {
  const { showToast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [productToDelete, setProductToDelete] = useState<AdminProductItem | null>(null);
  const [liveProducts, setLiveProducts] = useState<AdminProductItem[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [addingCategory, setAddingCategory] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/products", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to load products");
      }
      setLiveProducts(Array.isArray(data.products) ? data.products : []);
      setCategories(Array.isArray(data.categories) ? data.categories : []);
    } catch (err: unknown) {
      showToast(
        "Load Failed",
        err instanceof Error ? err.message : "Unable to load products"
      );
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    setAddingCategory(true);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed, description: "" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || "Failed to add category");
      }
      showToast("Category Added", `"${trimmed}" created.`);
      setNewCategoryName("");
      await loadProducts();
    } catch (err: unknown) {
      showToast(
        "Category Error",
        err instanceof Error ? err.message : "Unable to add category"
      );
    } finally {
      setAddingCategory(false);
    }
  };

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const allProducts: AdminProductItem[] = liveProducts;

  const filteredProducts = useMemo(() => {
    return allProducts.filter((prod) => {
      const matchesSearch = prod.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory =
        selectedCategory === "all" ||
        prod.categoryId === selectedCategory ||
        prod.category.toLowerCase() === selectedCategory.toLowerCase() ||
        (prod.categoryName || "").toLowerCase() === selectedCategory.toLowerCase();
      return matchesSearch && matchesCategory;
    });
  }, [allProducts, searchTerm, selectedCategory]);

  const handleDeleteConfirm = async () => {
    if (!productToDelete) return;

    try {
      const res = await fetch(`/api/admin/products/${productToDelete.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to delete product");
      }
      showToast("Product Deleted", `"${productToDelete.name}" has been deleted.`);
      setProductToDelete(null);
      await loadProducts();
    } catch (err: unknown) {
      showToast(
        "Delete Failed",
        err instanceof Error ? err.message : "Unable to delete product"
      );
    }
  };

  return (
    <FadeInSection className="space-y-6">
      {/* Top Bar: Heading + Add New Product Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-gold-hover block">
            PRODUCT MANAGEMENT
          </span>
          <h1 className="font-heading text-3xl font-normal text-dark">
            Products Catalog
          </h1>
        </div>

        <Button
          asChild
          className="rounded-full bg-gold hover:bg-gold-hover text-cream font-semibold text-xs uppercase tracking-wider px-6 py-3 shadow-md self-start sm:self-auto"
        >
          <Link href="/admin/products/new" className="inline-flex items-center space-x-2">
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Add New Product</span>
          </Link>
        </Button>
      </div>

      {/* Filter Row: Search Input + Category Dropdown */}
      <div className="bg-white rounded-2xl p-4 border border-blush/60 shadow-xs flex flex-col sm:flex-row items-center gap-4">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-dark-muted" />
          <Input
            type="text"
            placeholder="Search products by name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 bg-cream-light/50 border-blush/40 focus:border-gold rounded-xl text-xs py-2.5"
          />
        </div>

        <div className="w-full sm:w-56">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Filter products by category"
            className="w-full bg-cream-light/50 border border-blush/40 rounded-xl px-3 py-2.5 text-xs text-dark font-medium focus:outline-none focus:border-gold cursor-pointer"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Quick Add Category */}
      <form
        onSubmit={handleAddCategory}
        className="bg-white rounded-2xl p-4 border border-blush/60 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
      >
        <Input
          type="text"
          placeholder="New category name (e.g. Jeans, Stockings, Wallets, Available on Request)..."
          value={newCategoryName}
          onChange={(e) => setNewCategoryName(e.target.value)}
          className="flex-1 bg-cream-light/50 border-blush/40 focus:border-gold rounded-xl text-base sm:text-xs py-2.5"
        />
        <Button
          type="submit"
          disabled={addingCategory || !newCategoryName.trim()}
          className="rounded-xl px-5 py-2.5 text-xs uppercase tracking-wider shrink-0"
        >
          {addingCategory ? "Adding..." : "+ Add Category"}
        </Button>
      </form>

      {/* Desktop Products Table Area (hidden on mobile) */}
      <div className="hidden md:block bg-white rounded-3xl border border-blush/60 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-cream-light/70 border-b border-blush/40 text-[11px] font-bold uppercase tracking-wider text-dark-muted">
                <th className="py-4 px-6">Product</th>
                <th className="py-4 px-4">Category</th>
                <th className="py-4 px-4">Variants</th>
                <th className="py-4 px-4">Price</th>
                <th className="py-4 px-4">Status</th>
                <th className="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blush/30 text-xs">
              {filteredProducts.length > 0 ? (
                filteredProducts.map((product) => {
                  const variantCount = product.variants.length;
                  const isBag = product.category === "bag";

                  return (
                    <tr key={product.id} className="hover:bg-cream-light/30 transition-colors">
                      {/* Image + Name */}
                      <td className="py-3.5 px-6">
                        <div className="flex items-center space-x-3">
                          <div className="relative w-11 h-14 bg-cream-light rounded-lg overflow-hidden flex-shrink-0 border border-blush/40">
                            {product.images[0] ? (
                              <Image
                                src={product.images[0]}
                                alt={product.name}
                                fill
                                className="object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-dark-muted">
                                <ShoppingBag className="w-4 h-4 opacity-40" aria-hidden="true" />
                              </div>
                            )}
                          </div>
                          <div>
                            <p className="font-heading text-sm font-semibold text-dark">
                              {product.name}
                            </p>
                            <p className="text-[11px] text-dark-muted font-mono">
                              ID: {product.id}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-3.5 px-4 font-semibold text-dark capitalize">
                        {product.category}
                      </td>

                      {/* Variants Count */}
                      <td className="py-3.5 px-4 text-dark-muted">
                        {variantCount} {variantCount === 1 ? "variant" : "variants"}
                        {!isBag && (
                          <span className="block text-[10px] text-dark-muted/70">
                            ({Array.from(new Set(product.variants.map((v) => v.size).filter(Boolean))).join(", ")})
                          </span>
                        )}
                      </td>

                      {/* Price */}
                      <td className="py-3.5 px-4 font-mono font-bold text-gold-hover">
                        {formatPrice(product.price)}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        {product.isActive === false ? (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-50 text-rose-800 border border-rose-300">
                            Inactive
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-300">
                            Active
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-6 text-right space-x-2">
                        <Button
                          asChild
                          variant="ghost"
                          size="sm"
                          className="h-8 px-2.5 text-xs text-dark hover:text-gold"
                        >
                          <Link href={`/admin/products/${product.id}/edit`}>
                            <Edit2 className="h-3.5 w-3.5 mr-1" />
                            <span>Edit</span>
                          </Link>
                        </Button>

                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setProductToDelete(product)}
                          className="h-8 px-2.5 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5 mr-1" />
                          <span>Delete</span>
                        </Button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-dark-muted italic">
                    No products found matching your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Products Card List View (visible below md) */}
      <div className="md:hidden space-y-4">
        {filteredProducts.length > 0 ? (
          filteredProducts.map((product) => (
            <div key={product.id} className="bg-white rounded-3xl p-5 border border-blush/60 shadow-xs space-y-4">
              <div className="flex items-start space-x-3.5">
                <div className="relative w-16 h-20 bg-cream-light rounded-xl overflow-hidden flex-shrink-0 border border-blush/40">
                  {product.images[0] ? (
                    <Image
                      src={product.images[0]}
                      alt={product.name}
                      fill
                      className="object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-dark-muted">
                      <ShoppingBag className="w-5 h-5 opacity-40" aria-hidden="true" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    {product.isActive === false ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-50 text-rose-800 border border-rose-300">
                        Inactive
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-300">
                        Active
                      </span>
                    )}
                    <span className="font-mono text-xs font-bold text-gold-hover">
                      {formatPrice(product.price)}
                    </span>
                  </div>
                  <h3 className="font-heading text-base font-medium text-dark mt-1 truncate">
                    {product.name}
                  </h3>
                  <p className="text-xs text-dark-muted capitalize mt-0.5">
                    Category: {product.category}
                  </p>
                  <p className="text-[11px] text-dark-muted font-mono mt-0.5">
                    ID: {product.id}
                  </p>
                </div>
              </div>

              {/* Stacked Action Buttons */}
              <div className="flex items-center gap-2.5 pt-2 border-t border-blush/40">
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="flex-1 rounded-full text-xs font-semibold border-blush/60 hover:border-gold hover:text-gold"
                >
                  <Link href={`/admin/products/${product.id}/edit`} className="inline-flex items-center justify-center">
                    <Edit2 className="h-3.5 w-3.5 mr-1.5" />
                    <span>Edit</span>
                  </Link>
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setProductToDelete(product)}
                  className="flex-1 rounded-full text-xs font-semibold text-rose-600 border-rose-200 hover:bg-rose-50 hover:border-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                  <span>Delete</span>
                </Button>
              </div>
            </div>
          ))
        ) : (
          <div className="py-12 text-center text-dark-muted italic bg-white rounded-3xl border border-blush/60">
            No products found matching your search.
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal Stub */}
      {productToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-dark/60 backdrop-blur-xs"
            onClick={() => setProductToDelete(null)}
          />
          <div className="relative bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full border border-blush/60 shadow-2xl space-y-4 z-10">
            <button
              type="button"
              onClick={() => setProductToDelete(null)}
              className="absolute top-4 right-4 text-dark-muted hover:text-dark"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="w-12 h-12 rounded-full bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="h-6 w-6 stroke-[2]" />
            </div>
            <div className="space-y-1">
              <h3 className="font-heading text-xl font-normal text-dark">
                Delete Product?
              </h3>
              <p className="text-xs text-dark-muted leading-relaxed font-light">
                Are you sure you want to delete <span className="font-bold text-dark">&ldquo;{productToDelete.name}&rdquo;</span>? This action cannot be undone once backend synchronization is active.
              </p>
            </div>
            <div className="flex items-center justify-end space-x-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setProductToDelete(null)}
                className="rounded-full text-xs font-semibold px-5 py-2.5"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleDeleteConfirm}
                className="rounded-full bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs px-5 py-2.5"
              >
                Confirm Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </FadeInSection>
  );
}
