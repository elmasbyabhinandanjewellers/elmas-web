import ProductDetailClient from "./ProductDetailClient";
import { getOptimizedImageUrl } from "@/lib/cloudinary";

const getImageUrl = (image) => {
  if (!image) return null;
  let raw = null;
  if (typeof image === "string") raw = image;
  else if (image?.url) raw = image.url;
  else if (image?.secure_url) raw = image.secure_url;
  return raw ? getOptimizedImageUrl(raw, { width: 1200 }) : null;
};

export async function generateMetadata({ params }) {
  const { slug } = params;

  try {
    const baseUrl =
      process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8001/api";
    const res = await fetch(`${baseUrl}/products/slug/${slug}`, {
      next: { revalidate: 3600 },
    });

    if (!res.ok) return {};

    const data = await res.json();
    const product =
      data?.data?.product || data?.product || data?.data || data;

    if (!product?.name) return {};

    const firstImage =
      Array.isArray(product.images) && product.images.length > 0
        ? getImageUrl(product.images[0])
        : product.image
          ? getImageUrl(product.image)
          : null;

    const title = `${product.name} | Elmas by Abhinandan Jewellers`;
    const description =
      product.description ||
      "Explore premium 999 pure silver décor, god idols, and gifts at Elmas by Abhinandan Jewellers.";

    return {
      title,
      description,
      openGraph: {
        type: "website",
        locale: "en_IN",
        siteName: "Elmas by Abhinandan Jewellers",
        title,
        description,
        images: firstImage
          ? [{ url: firstImage, width: 1200, height: 630, alt: product.name }]
          : [],
      },
    };
  } catch {
    return {};
  }
}

export default function ProductPage({ params }) {
  return <ProductDetailClient slug={params.slug} />;
}
