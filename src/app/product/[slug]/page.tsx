import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getStorefrontProductBySlug, getStorefrontProducts, inr, resolveProductPricing } from "@/lib/catalog";
import { ProductGrid } from "@/components/product-grid";
import { ProductActions } from "@/components/product-actions";
import { ProductGallery } from "@/components/product-gallery";

export async function generateStaticParams() {
  const products = await getStorefrontProducts();
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await getStorefrontProductBySlug(slug);
  return p ? {
    title: p.title,
    description: p.description,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: { title: `${p.title} | YAS`, description: p.description, type: "website", url: `/product/${p.slug}`, images: [{ url: p.image, alt: p.title }] },
    twitter: { card: "summary_large_image", title: `${p.title} | YAS`, description: p.description, images: [p.image] },
  } : { title: "Product not found", robots: { index: false, follow: false } };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getStorefrontProductBySlug(slug);
  if (!p) notFound();

  const pricing = resolveProductPricing(p.price, p.salePrice);
  const galleryImages = p.images && p.images.length > 0 ? p.images : [p.image];
  const relatedProducts = (await getStorefrontProducts()).filter((product) => product.id !== p.id).slice(0, 4);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.title,
    image: p.image,
    description: p.description,
    sku: p.id,
    brand: { "@type": "Brand", name: "YAS" },
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: pricing.effectivePrice,
      availability: "https://schema.org/InStock",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <div className="breadcrumbs">
        <Link href="/">Home</Link> / <Link href="/shop">Shop</Link> / {p.title}
      </div>
      <section className="product-detail">
        <ProductGallery images={galleryImages} title={p.title} />
        <div className="product-copy">
          <span className="eyebrow">YAS ORIGINAL · {p.category}</span>
          <h1>{p.title}</h1>
          {pricing.hasDiscount && (
            <span className="product-detail-discount">
              {pricing.discountPercent}% OFF
            </span>
          )}
          <ProductActions
            productId={p.id}
            title={p.title}
            price={pricing.regularPrice}
            salePrice={pricing.salePrice}
            variants={p.variants ?? []}
          />
          <p className="product-description">Inclusive of all taxes. {p.description}</p>
          <p className="product-delivery">Made to order and fulfilled across India. Delivery estimates are confirmed at checkout.</p>
          <details open>
            <summary>Product details</summary>
            <p>240 GSM combed cotton · High-density DTG print · Relaxed Indian fit</p>
          </details>
          <details>
            <summary>Care instructions</summary>
            <p>Wash inside out in cold water. Do not iron on print.</p>
          </details>
          <details>
            <summary>Size guide</summary>
            <p>S 38″ · M 40″ · L 42″ · XL 44″ · XXL 46″</p>
          </details>
        </div>
      </section>
      {relatedProducts.length > 0 && (
        <section className="section product-recommendations">
          <h2>You may also like.</h2>
          <ProductGrid products={relatedProducts} />
        </section>
      )}
    </>
  );
}
