import { Suspense } from "react";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShopCatalog } from "@/components/shop/ShopCatalog";
import { getLiveCategories } from "@/lib/api/catalog";

interface CategoryPageProps {
  params: Promise<{ category: string }>;
}

const CATEGORY_DATA: Record<
  string,
  {
    internalCategory: "bag" | "shoe" | "top" | "jean" | "stockings" | "new-arrival" | "fast-selling";
    title: string;
    description: string;
    metaTitle: string;
    metaDescription: string;
  }
> = {
  bags: {
    internalCategory: "bag",
    title: "Bags & Totes",
    description: "",
    metaTitle: "Bags & Clutches | Cloudlette",
    metaDescription: "Shop bags, clutches, and totes by Cloudlette.",
  },
  bag: {
    internalCategory: "bag",
    title: "Bags & Totes",
    description: "",
    metaTitle: "Bags & Clutches | Cloudlette",
    metaDescription: "Shop bags, clutches, and totes by Cloudlette.",
  },
  shoes: {
    internalCategory: "shoe",
    title: "Shoes & Heels",
    description: "",
    metaTitle: "Shoes & Heels | Cloudlette",
    metaDescription: "Explore Cloudlette's collection of heels, mules, and slides.",
  },
  shoe: {
    internalCategory: "shoe",
    title: "Shoes & Heels",
    description: "",
    metaTitle: "Shoes & Heels | Cloudlette",
    metaDescription: "Explore Cloudlette's collection of heels, mules, and slides.",
  },
  tops: {
    internalCategory: "top",
    title: "Tops & Blouses",
    description: "",
    metaTitle: "Tops & Blouses | Cloudlette",
    metaDescription: "Discover blouses, wraps, and tops by Cloudlette.",
  },
  top: {
    internalCategory: "top",
    title: "Tops & Blouses",
    description: "",
    metaTitle: "Tops & Blouses | Cloudlette",
    metaDescription: "Discover blouses, wraps, and tops by Cloudlette.",
  },
  "new-arrivals": {
    internalCategory: "new-arrival",
    title: "New Arrivals",
    description: "",
    metaTitle: "New Arrivals",
    metaDescription: "Shop the latest bags, shoes, and tops at Cloudlette.",
  },
  "new-arrival": {
    internalCategory: "new-arrival",
    title: "New Arrivals",
    description: "",
    metaTitle: "New Arrivals",
    metaDescription: "Shop the latest bags, shoes, and tops at Cloudlette.",
  },
  "fast-selling": {
    internalCategory: "fast-selling",
    title: "Best Selling",
    description: "",
    metaTitle: "Best Selling",
    metaDescription: "Discover our most popular bags, shoes, and tops at Cloudlette.",
  },
  jean: {
    internalCategory: "jean",
    title: "Jean",
    description: "",
    metaTitle: "Jean | Cloudlette",
    metaDescription: "Shop jeans at Cloudlette.",
  },
  jeans: {
    internalCategory: "jean",
    title: "Jean",
    description: "",
    metaTitle: "Jean | Cloudlette",
    metaDescription: "Shop jeans at Cloudlette.",
  },
  stockings: {
    internalCategory: "stockings",
    title: "Stockings",
    description: "",
    metaTitle: "Stockings | Cloudlette",
    metaDescription: "Shop stockings at Cloudlette.",
  },
};

export async function generateMetadata(props: CategoryPageProps): Promise<Metadata> {
  const params = await props.params;
  const slugLower = params.category.toLowerCase();
  const cat = CATEGORY_DATA[slugLower];

  if (cat) {
    return {
      title: cat.metaTitle,
      description: cat.metaDescription,
      openGraph: {
        title: cat.metaTitle,
        description: cat.metaDescription,
        type: "website",
        url: `https://cloudlette.com.ng/shop/${params.category}`,
      },
    };
  }

  const liveCats = await getLiveCategories().catch(() => []);
  const dynamicCat = liveCats.find((c) => c.slug.toLowerCase() === slugLower);
  if (!dynamicCat) {
    return {
      title: "Category Not Found | Cloudlette",
      description: "The requested category does not exist in our catalog.",
    };
  }

  return {
    title: `${dynamicCat.name} | Cloudlette`,
    description: dynamicCat.description || `Shop ${dynamicCat.name} at Cloudlette.`,
    openGraph: {
      title: `${dynamicCat.name} | Cloudlette`,
      description: dynamicCat.description || `Shop ${dynamicCat.name} at Cloudlette.`,
      type: "website",
      url: `https://cloudlette.com.ng/shop/${params.category}`,
    },
  };
}

export default async function CategoryPage(props: CategoryPageProps) {
  const params = await props.params;
  const slugLower = params.category.toLowerCase();
  const cat = CATEGORY_DATA[slugLower];

  let forcedCategory: string;
  let title: string;
  let description: string;

  if (cat) {
    forcedCategory = cat.internalCategory;
    title = cat.title;
    description = cat.description;
  } else {
    const liveCats = await getLiveCategories().catch(() => []);
    const dynamicCat = liveCats.find((c) => c.slug.toLowerCase() === slugLower);
    if (!dynamicCat) {
      notFound();
    }
    forcedCategory = dynamicCat.slug;
    title = dynamicCat.name;
    description = dynamicCat.description || "";
  }

  return (
    <Suspense
      fallback={
        <div className="w-full px-4 sm:px-8 lg:px-16 py-14">
          <div className="h-8 w-48 bg-blush/40 rounded animate-pulse mb-8" />
          <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="aspect-[3/4] bg-cream-light/80 rounded-xl animate-pulse border border-blush/40"
              />
            ))}
          </div>
        </div>
      }
    >
      <ShopCatalog
        forcedCategory={forcedCategory}
        title={title}
        description={description}
      />
    </Suspense>
  );
}
