import { Metadata } from "next";
import { getLiveProductBySlug } from "@/lib/api/catalog";
import { SITE_URL } from "@/lib/site-config";
import { ProductDetailClient } from "./ProductDetailClient";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata(props: ProductPageProps): Promise<Metadata> {
  const params = await props.params;
  let product = null;
  try {
    product = await getLiveProductBySlug(params.slug);
  } catch {
    product = null;
  }

  if (!product) {
    return {
      title: "Product Not Found",
      description: "The requested piece could not be located.",
    };
  }

  const title = product.name;
  const description =
    product.shortDescription ||
    product.description ||
    `Shop ${product.name} at Cloudlette.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      url: `${SITE_URL}/product/${product.slug}`,
      images: product.images.length > 0 ? [{ url: product.images[0], alt: product.name }] : [],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: product.images.length > 0 ? [product.images[0]] : [],
    },
  };
}

export default async function ProductDetailPage(props: ProductPageProps) {
  const params = await props.params;
  return <ProductDetailClient slug={params.slug} />;
}
