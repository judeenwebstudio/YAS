import Image from "next/image";
import Link from "next/link";
import type { PublicSiteSettings } from "@/lib/site-settings";
import type { getPublicContactLinks } from "@/lib/public-contact";

interface AboutUsPageProps {
  settings?: PublicSiteSettings | null;
  contact?: ReturnType<typeof getPublicContactLinks> | null;
}



export function AboutUsPage({ settings, contact }: AboutUsPageProps) {
  const supportEmail = settings?.supportEmail || contact?.email || "yaspod2004@gmail.com";
  const supportEmailHref = contact?.emailHref || `mailto:${supportEmail}`;

  return (
    <article className="yas-about-page">
      {/* 1. HERO SECTION */}
      <section className="yas-about-hero">
        <div className="yas-about-hero-content">
          <span className="eyebrow">YAS / INDIA</span>
          <h1 className="yas-about-hero-title">WEAR YOUR ATTITUDE.</h1>
          <p className="yas-about-hero-copy">
            YAS is a premium Indian streetwear brand created for people who want their style to speak before they do.
          </p>
          <p className="yas-about-hero-copy">
            We believe fashion is more than clothing. It is confidence, identity, expression, and attitude.
          </p>
        </div>
        <div className="yas-about-hero-logo-wrap">
          <Image
            src="/branding/yas-official-logo.png"
            alt="YAS"
            width={320}
            height={128}
            className="yas-about-official-logo"
            priority
          />
        </div>
      </section>


      {/* 2. BRAND STORY SECTION */}
      <section className="yas-about-section yas-about-story">
        <div className="yas-about-container">
          <div className="yas-about-header">
            <span className="eyebrow">OUR STORY</span>
            <h2>BUILT FOR INDIVIDUALITY.</h2>
          </div>
          <div className="yas-about-story-grid">
            <div className="yas-about-story-text">
              <p>
                YAS brings together bold design, comfortable fits, and modern streetwear made for everyday expression.
              </p>
              <p>
                Our collections are designed for people who prefer to stand out rather than blend in.
              </p>
              <p>
                From oversized T-shirts and hoodies to accessories and lifestyle products, every YAS piece is created with a strong focus on style, comfort, and visual identity.
              </p>
            </div>
            <div className="yas-about-story-media">
              <div className="yas-about-image-frame">
                <Image
                  src="/hero/yas-premium-couple.png"
                  alt="YAS Premium Indian Streetwear"
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  style={{ objectFit: "cover" }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. MADE FOR INDIA SECTION */}
      <section className="yas-about-section yas-about-dark-section">
        <div className="yas-about-container">
          <span className="eyebrow eyebrow-accent">MADE FOR INDIA</span>
          <h2>STREETWEAR FOR HERE.</h2>
          <div className="yas-about-dark-content">
            <p>
              YAS is built for the Indian market with products, pricing, delivery, and customer experience designed around customers across India.
            </p>
            <p>
              We aim to make premium streetwear more accessible while maintaining a bold and distinctive brand identity.
            </p>
          </div>
        </div>
      </section>

      {/* 4. MADE-TO-ORDER SECTION */}
      <section className="yas-about-section">
        <div className="yas-about-container">
          <span className="eyebrow">HOW WE CREATE</span>
          <h2>MADE WHEN YOU ORDER.</h2>
          <div className="yas-about-text-block">
            <p>
              Many YAS products are produced after an order is placed.
            </p>
            <p>
              This made-to-order approach helps us offer fresh designs while reducing unnecessary inventory and overproduction.
            </p>
            <p>
              Production, printing, fulfilment, and shipping may be handled through trusted third-party fulfilment and logistics partners.
            </p>
          </div>
        </div>
      </section>

      {/* 5. WHAT WE STAND FOR (VALUES GRID) */}
      <section className="yas-about-section yas-about-values-section">
        <div className="yas-about-container">
          <div className="yas-about-header">
            <span className="eyebrow">YAS VALUES</span>
            <h2>WHAT WE STAND FOR.</h2>
          </div>
          <div className="yas-about-values-grid">
            <div className="yas-about-value-card">
              <div className="value-card-accent" />
              <h3>BOLD DESIGN</h3>
              <p>Streetwear created to make a statement.</p>
            </div>
            <div className="yas-about-value-card">
              <div className="value-card-accent" />
              <h3>COMFORT</h3>
              <p>Everyday fits designed for style and ease.</p>
            </div>
            <div className="yas-about-value-card">
              <div className="value-card-accent" />
              <h3>QUALITY</h3>
              <p>Carefully selected products and print standards.</p>
            </div>
            <div className="yas-about-value-card">
              <div className="value-card-accent" />
              <h3>INDIVIDUALITY</h3>
              <p>Wear what represents you.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. BRAND ATTITUDE SECTION */}
      <section className="yas-about-section yas-about-attitude-section">
        <div className="yas-about-container">
          <span className="eyebrow">OUR ATTITUDE</span>
          <div className="yas-about-attitude-content">
            <p>YAS is not about following every trend.</p>
            <p>It is about choosing what represents you.</p>
            <div className="yas-about-attitude-lines">
              <span>Your style.</span>
              <span>Your identity.</span>
              <span>Your attitude.</span>
            </div>
            <strong className="yas-about-attitude-highlight">WEAR YOUR ATTITUDE.</strong>
          </div>
        </div>
      </section>

      {/* 7. LOGO BRAND BLOCK */}
      <section className="yas-about-brand-block">
        <div className="yas-about-container">
          <Image
            src="/branding/yas-official-logo.png"
            alt="YAS"
            width={180}
            height={72}
            className="yas-about-brand-block-logo"
          />
          <p className="brand-block-tagline">PREMIUM INDIAN STREETWEAR.</p>
          <p className="brand-block-sub">WEAR YOUR ATTITUDE.</p>
        </div>
      </section>

      {/* 8. CONTACT / SUPPORT CTA */}
      <section className="yas-about-section yas-about-cta-section">
        <div className="yas-about-container">
          <h2>NEED HELP?</h2>
          <p className="cta-desc">
            Questions about YAS, your order, or our products? We&rsquo;re here to help.
          </p>
          {supportEmail && (
            <p className="cta-email-wrap">
              Email:{" "}
              <a href={supportEmailHref} className="cta-email-link">
                {supportEmail}
              </a>
            </p>
          )}
          <div className="cta-action">
            <Link href="/contact" className="button dark cta-button">
              CONTACT YAS
            </Link>
          </div>
        </div>
      </section>
    </article>
  );
}
