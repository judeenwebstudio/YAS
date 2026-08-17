import Image from "next/image";
import Link from "next/link";
import { ArrowRight, RefreshCw, ShieldCheck, Truck } from "lucide-react";
import { Oswald } from "next/font/google";
import { ProductGrid } from "@/components/product-grid";
import { BRAND } from "@/lib/brand";
import { getHomepageEssentialProducts, getNewArrivalProducts } from "@/lib/catalog";
import { getActiveHomepageCampaign, getActiveHomepageCategoryPromos, getActiveHomepageHero } from "@/lib/banners";

const heroDisplay = Oswald({ subsets: ["latin"], weight: ["500", "600"], display: "swap" });
export const dynamic = "force-dynamic";

export default async function Home() {
  const [newArrivals, essentials, heroBanner, categoryPromos, featuredCampaign] = await Promise.all([
    getNewArrivalProducts(),
    getHomepageEssentialProducts(),
    getActiveHomepageHero(),
    getActiveHomepageCategoryPromos(),
    getActiveHomepageCampaign(),
  ]);
  const headingParts=(heroBanner?.heading||"Wear Your Attitude.").trim().split(/\s+/);
  const outlinedHeading=headingParts.pop()||"Attitude.";
  const solidHeading=headingParts.join(" ")||"Wear Your";
  const categoryPromoByRoute=new Map(categoryPromos.map((promo)=>[promo.primaryButtonUrl,promo]));
  const homepageCategories=[
    ["Men","/men","/categories/men.png","YAS men's streetwear category"],
    ["Women","/women","/categories/women.png","YAS women's streetwear category"],
    ["Unisex","/unisex","/categories/unisex.png","YAS unisex streetwear category"],
    ["Kids","/kids","/categories/kids.png","YAS kids streetwear category"],
  ] as const;

  return (
    <>
      <section className="hero">
        <div className="hero-content">
          <div className="eyebrow">{heroBanner?.eyebrow||"YAS / DROP 01"}</div>
          <h1>
            <span className={`${heroDisplay.className} hero-title-solid`}>{solidHeading}</span>
            <em className="hero-title-outline">{outlinedHeading}</em>
          </h1>
          <p>{heroBanner?.subheading||"Bold streetwear created for people who refuse to blend in."}</p>
          <div className="actions">
            <Link className="button light" href={heroBanner?.primaryButtonUrl||"/shop"}>
              {heroBanner?.primaryButtonLabel||"Shop Now"} <ArrowRight />
            </Link>
            {(heroBanner?.secondaryButtonLabel||!heroBanner)?<Link className="button ghost" href={heroBanner?.secondaryButtonUrl||"/new-arrivals"}>{heroBanner?.secondaryButtonLabel||"Explore New Arrivals"}</Link>:null}
          </div>
        </div>
        <div className="hero-visual">
          <Image className={heroBanner?.mobileMedia?"hero-desktop-image":undefined}
            src={heroBanner?.desktopMedia.publicUrl||BRAND.assets.heroImage}
            alt={heroBanner?.desktopMedia.altText||"YAS premium male and female models"}
            fill
            sizes="(max-width: 800px) 92vw, 48vw"
            priority
          />
          {heroBanner?.mobileMedia?<Image className="hero-mobile-image" src={heroBanner.mobileMedia.publicUrl} alt={heroBanner.mobileMedia.altText} fill sizes="92vw" priority/>:null}
        </div>
        <span className="hero-mark">YAS</span>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <span className="eyebrow">EXPLORE YAS</span>
            <h2>SHOP BY CATEGORY</h2>
            <p className="category-intro">Find your fit. Own your look.</p>
          </div>
        </div>
        <div className="categories" aria-label="Shop by category">
          {homepageCategories.map(([label,href,fallbackImage,fallbackAlt],index)=>{
            const promo=categoryPromoByRoute.get(href);
            return <Link className={`category-card category-card-${index+1}`} href={href} key={href}>
              <Image
                src={promo?.desktopMedia.publicUrl||fallbackImage}
                alt={promo?.desktopMedia.altText||fallbackAlt}
                fill
                sizes="(max-width: 800px) 90vw, (max-width: 1200px) 45vw, 23vw"
              />
              <span className="category-card-overlay" aria-hidden="true"/>
              <span className="category-card-content"><b>{label}</b><small>Shop Now <ArrowRight aria-hidden="true"/></small></span>
            </Link>;
          })}
        </div>
      </section>

      {newArrivals.length > 0 ? (
        <section className="section">
          <div className="section-head">
            <div>
              <span className="eyebrow">FRESH FROM THE STUDIO</span>
              <h2>New arrivals.</h2>
            </div>
            <Link href="/new-arrivals">
              Shop new <ArrowRight />
            </Link>
          </div>
          <ProductGrid products={newArrivals.slice(0, 4)} />
        </section>
      ) : null}

      <section className="featured-campaign" aria-label="Featured Collection">
        <Link className="featured-campaign-artwork" href="/shop" aria-label="Shop the YAS Own the Street collection">
          <Image
            src={featuredCampaign?.desktopMedia.publicUrl||"/campaign/yas-own-the-street.png"}
            alt="YAS Own the Street featured streetwear collection campaign"
            width={1672}
            height={941}
            sizes="100vw"
          />
        </Link>
      </section>

      {essentials.length > 0 ? (
        <section className="section">
          <div className="section-head">
            <div>
              <span className="eyebrow">YAS PICKS</span>
              <h2>YAS ESSENTIALS.</h2>
            </div>
          </div>
          <ProductGrid products={essentials} />
        </section>
      ) : null}

      <section className="values">
        {[
          [ShieldCheck, "Premium quality", "Dense cotton. Built to last."],
          [RefreshCw, "Easy returns", "7-day return window."],
          [Truck, "Pan-India delivery", "Tracked to your door."],
        ].map(([Icon, title, description]) => (
          <div key={String(title)}>
            <Icon />
            <h3>{String(title)}</h3>
            <p>{String(description)}</p>
          </div>
        ))}
      </section>

    </>
  );
}
