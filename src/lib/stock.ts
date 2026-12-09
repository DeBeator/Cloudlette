export interface StockItem {
  variantId: string;
  productId: string;
  productName: string;
  category: string;
  color: string;
  size: string;
  image: string;
  stockQty: number;
}

export function getStockStatusInfo(qty: number): {
  label: string;
  statusKey: "in-stock" | "low-stock" | "out-of-stock";
  badgeStyle: string;
} {
  if (qty <= 0) {
    return {
      label: "Out of Stock",
      statusKey: "out-of-stock",
      badgeStyle: "bg-rose-50 text-rose-800 border-rose-300",
    };
  }
  if (qty <= 3) {
    return {
      label: "Low Stock",
      statusKey: "low-stock",
      badgeStyle: "bg-amber-50 text-amber-800 border-amber-300",
    };
  }
  return {
    label: "In Stock",
    statusKey: "in-stock",
    badgeStyle: "bg-emerald-50 text-emerald-800 border-emerald-300",
  };
}
