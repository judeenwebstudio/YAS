import type { Metadata } from "next";
import Link from "next/link";
import { getBestSellerProducts, getNewArrivalProducts, getStorefrontProducts, getStorefrontProductsByCategory, searchStorefrontProducts } from "@/lib/catalog";
import { ProductGrid } from "@/components/product-grid";
import { CustomerOrderTracker } from "@/components/customer-order-tracker";
import { StorefrontInfoPage, StorefrontInfoSection } from "@/components/storefront-info-page";
import { AboutUsPage } from "@/components/about-us-page";
import { getPublicSiteSettings } from "@/lib/site-settings";

import { getPublicContactLinks } from "@/lib/public-contact";

const labels: Record<string, string> = {
  shop: "Shop all",
  men: "Men",
  women: "Women",
  unisex: "Unisex",
  couples: "Couples Collection",
  kids: "Kids Collection",
  customize: "Custom Print Studio",
  "oversized-t-shirts": "Oversized T-Shirts",
  "new-arrivals": "New Arrivals",
  "best-sellers": "Best Sellers",
  search: "Search",
  wishlist: "Wishlist",
  cart: "Your Cart",
  checkout: "Checkout",
  "payment-result": "Payment Result",
  login: "Login",
  register: "Create Account",
  account: "My Account",
  orders: "Order History",
  "order-details": "Order Details",
  "track-order": "Track Order",
  about: "About YAS",
  contact: "Contact",
  faq: "Frequently Asked Questions",
  "size-guide": "Size Guide",
  "shipping-policy": "Shipping Policy",
  "returns-refunds": "Return and Refund Policy",
  "cancellation-policy": "Cancellation Policy",
  "privacy-policy": "Privacy Policy",
  "terms-conditions": "Terms and Conditions",
};

const seoDescriptions: Record<string, string> = {
  shop: "Shop active YAS streetwear collections available across India.",
  men: "Explore active YAS streetwear styles for men.",
  women: "Explore active YAS streetwear styles for women.",
  unisex: "Explore active YAS streetwear styles for everyone.",
  couples: "Explore active YAS streetwear styles for couples.",
  kids: "Explore active YAS streetwear styles for kids.",
  customize: "Send an enquiry for a custom YAS T-shirt design.",
  "new-arrivals": "Discover the newest active YAS streetwear releases.",
  "best-sellers": "Explore YAS products selected from verified sales or editorial merchandising.",
  about: "Discover YAS, a premium Indian streetwear brand built around bold design, individuality, comfort, and the attitude to stand out.",
  contact: "Contact YAS customer support about products, sizing or an existing order.",
  faq: "Answers to common questions about YAS orders, delivery, sizing and payments.",
  "size-guide": "Compare YAS garment measurements and choose your preferred fit.",
  "shipping-policy": "How YAS processes, dispatches and delivers print-on-demand orders across India.",
  "returns-refunds": "Eligibility, timelines and review for YAS returns, replacements and refunds.",
  "cancellation-policy": "When a YAS order can be cancelled before production begins.",
  "privacy-policy": "How YAS collects, uses and protects customer information.",
  "terms-conditions": "Terms that apply when browsing, purchasing from or using the YAS website.",
};


export async function generateMetadata({
  params,
}: {
  params: Promise<{ page?: string[] }>;
}): Promise<Metadata> {
  const key = (await params).page?.join("/") ?? "shop";
  const title = labels[key] ?? "YAS";
  const description = seoDescriptions[key] || `Information from ${title} at YAS.`;
  return {
    title,
    description,
    alternates: { canonical: `/${key}` },
    openGraph: { title: `${title} | YAS`, description, type: "website", url: `/${key}`, images: [{ url: "/hero/yas-premium-couple.png", alt: "YAS premium Indian streetwear" }] },
    twitter: { card: "summary_large_image", title: `${title} | YAS`, description, images: ["/hero/yas-premium-couple.png"] },
    robots: ["search", "cart", "wishlist", "checkout", "payment-result", "login", "register", "account", "orders", "order-details"].includes(key)
      ? { index: false, follow: key === "search" }
      : undefined,
  };
}

const policies: Record<string, string[]> = {
  "shipping-policy": [
    "Orders are usually processed within 2–4 business days.",
    "Delivery estimates and charges are shown at checkout for Indian PIN codes.",
    "Tracking is shared after the print-on-demand partner dispatches the order.",
  ],
  "returns-refunds": [
    "Request a return within 7 days of delivery for eligible unworn products.",
    "Print-on-demand items with size issues are reviewed under the published eligibility rules.",
    "Approved refunds return to the original payment method; COD refunds require bank details.",
  ],
  "cancellation-policy": [
    "Orders can be cancelled before production begins.",
    "Once submitted for printing, an order cannot normally be cancelled.",
    "YAS may cancel and refund orders affected by stock or serviceability issues.",
  ],
  "privacy-policy": [
    "We collect only the information needed to provide orders, support and account services.",
    "Payment card data is handled by the payment provider and is not stored by YAS.",
    "You may request access, correction or deletion of eligible personal data.",
  ],
  "terms-conditions": [
    "By using this website you agree to provide accurate order and contact information.",
    "Product colours may vary slightly by screen and print batch.",
    "These terms are governed by applicable laws of India.",
  ],
};

const policyDescriptions: Record<string, string> = {
  "shipping-policy": "How YAS processes, dispatches and delivers print-on-demand orders across India.",
  "returns-refunds": "Eligibility, timelines and the review process for returns, replacements and refunds.",
  "cancellation-policy": "When an order can be cancelled before it enters print-on-demand production.",
  "privacy-policy": "How YAS collects, uses and protects information needed to serve customers.",
  "terms-conditions": "The terms that apply when browsing, purchasing from or using the YAS website.",
};

const policySectionTitles = ["Overview", "What to expect", "Important information"];

const states = [
  "Andhra Pradesh",
  "Assam",
  "Bihar",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Tamil Nadu",
  "Telangana",
  "Uttar Pradesh",
  "West Bengal",
];

function Checkout() {
  return (
    <div className="checkout-grid">
      <form className="form" action="/api/checkout" method="post">
        <h2>Delivery details</h2>
        <input name="fullName" placeholder="Full name" required />
        <input name="phone" placeholder="10-digit mobile number" pattern="[6-9][0-9]{9}" required />
        <input name="email" type="email" placeholder="Email" required />
        <input name="address" placeholder="Address" required />
        <input name="landmark" placeholder="Apartment or landmark" />
        <div>
          <input name="city" placeholder="City" required />
          <select name="state" required>
            <option value="">State</option>
            {states.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <input name="pinCode" placeholder="6-digit PIN code" pattern="[0-9]{6}" required />
        <textarea name="notes" placeholder="Order notes" />
        <h2>Payment</h2>
        <label>
          <input type="radio" name="paymentMethod" value="RAZORPAY" defaultChecked /> Razorpay (UPI, cards, wallets)
        </label>
        <label>
          <input type="radio" name="paymentMethod" value="COD" /> Cash on Delivery (+₹49)
        </label>
        <button className="button dark">Place secure order</button>
      </form>
      <aside className="summary">
        <h2>Order summary</h2>
        <p>Prices and stock are recalculated securely on the server before your order is created.</p>
        <hr />
        <p>
          Shipping <b>Free above ₹999</b>
        </p>
        <p>
          GST <b>Included</b>
        </p>
      </aside>
    </div>
  );
}

export default async function ContentPage({
  params,
  searchParams,
}: {
  params: Promise<{ page?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const key = (await params).page?.join("/") ?? "shop";
  const queryParams = await searchParams;
  const title = labels[key] ?? "Page not found";
  const publicSettings = ["contact", "about"].includes(key) ? await getPublicSiteSettings() : null;
  const publicContact = publicSettings ? getPublicContactLinks(publicSettings) : null;

  if (key === "about")
    return <AboutUsPage settings={publicSettings} contact={publicContact} />;


  if (["shop", "men", "women", "unisex", "couples", "kids", "customize", "oversized-t-shirts", "new-arrivals", "best-sellers", "search"].includes(key)) {
    const rawQuery = queryParams.q;
    const query = (Array.isArray(rawQuery) ? rawQuery[0] : rawQuery || "").trim();

    if (key === "search") {
      const searchProducts = query ? await searchStorefrontProducts(query) : [];
      const hasQuery = Boolean(query);
      const hasResults = searchProducts.length > 0;

      return (
        <section className="yas-search-page">
          <div className="yas-search-hero">
            <span className="eyebrow">YAS / SEARCH</span>
            <h1 className="yas-search-title">FIND YOUR FIT.</h1>
            <p className="yas-search-sub">Search by product, category or SKU.</p>
          </div>

          <form className="yas-search-bar-form" action="/search" method="get" role="search">
            <label htmlFor="yas-search-input" className="sr-only">
              Search products, categories or SKU
            </label>
            <div className="yas-search-input-wrap">
              <svg className="yas-search-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                id="yas-search-input"
                name="q"
                type="search"
                defaultValue={query}
                placeholder="Search products, categories or SKU"
                autoComplete="off"
              />
              <button className="yas-search-btn" type="submit">
                SEARCH
              </button>
            </div>
          </form>

          {(!hasQuery || !hasResults) && (
            <div className="yas-search-suggestions">
              <span className="suggestions-label">Popular Categories:</span>
              <div className="suggestions-tags">
                <Link href="/men">Men</Link>
                <Link href="/women">Women</Link>
                <Link href="/unisex">Unisex</Link>
                <Link href="/oversized-t-shirts">Oversized T-Shirts</Link>
                <Link href="/new-arrivals">New Arrivals</Link>
                <Link href="/search?q=caps+hats">Caps &amp; Hats</Link>
              </div>
            </div>
          )}


          <div className="yas-search-meta">
            {!hasQuery ? (
              <span>Start typing to discover YAS products.</span>
            ) : (
              <span>
                {searchProducts.length} {searchProducts.length === 1 ? "result" : "results"} for &ldquo;{query}&rdquo;
              </span>
            )}
          </div>

          {hasResults ? (
            <ProductGrid products={searchProducts} />
          ) : (
            <div className="yas-search-empty" role="status">
              {!hasQuery ? (
                <>
                  <h2>What are you looking for?</h2>
                  <p>Search by product name, category or SKU.</p>
                  <div className="empty-actions">
                    <Link className="button dark" href="/shop">
                      EXPLORE ALL PRODUCTS &rarr;
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <h2>No matches found.</h2>
                  <p>We couldn&apos;t find anything for &ldquo;{query}&rdquo;. Try a different search.</p>
                  <div className="empty-actions">
                    <Link className="button dark" href="/shop">
                      EXPLORE ALL PRODUCTS &rarr;
                    </Link>
                    <Link className="button outline" href="/shop">
                      Browse Clothing
                    </Link>
                  </div>
                </>
              )}
            </div>
          )}
        </section>
      );
    }

    let p = await getStorefrontProducts();
    let emptyMessage = "There are no active products in this collection yet.";

    if (["men", "women", "unisex", "couples", "kids"].includes(key)) {
      p = await getStorefrontProductsByCategory(key);
      emptyMessage = `No active ${title.toLowerCase()} products are available right now.`;
    }
    if (key === "oversized-t-shirts") p = p.filter((x) => String(x.category).toLowerCase().includes("oversized") || String(x.title).toLowerCase().includes("oversized"));
    if (key === "new-arrivals") {
      p = await getNewArrivalProducts();
      emptyMessage = "No new arrivals have been published yet.";
    }
    if (key === "best-sellers") {
      p = await getBestSellerProducts();
      emptyMessage = "Best sellers will appear after verified sales or editorial selection.";
    }

    return (
      <section className="section listing">
        <span className="eyebrow">YAS / INDIA</span>
        <h1>{title}</h1>
        <p>{p.length} statement styles · Premium 240 GSM cotton streetwear</p>
        <ProductGrid products={p} emptyMessage={emptyMessage} />
      </section>
    );
  }



  if (key === "checkout")
    return (
      <section className="section">
        <span className="eyebrow">SECURE CHECKOUT</span>
        <h1>{title}</h1>
        <Checkout />
      </section>
    );

  if (key === "cart" || key === "wishlist")
    return (
      <section className="empty">
        <h1>{title}</h1>
        <p>Your {key} is waiting for your next statement piece.</p>
        <Link className="button dark" href="/shop">
          Explore the drop
        </Link>
      </section>
    );

  if (["login", "register"].includes(key))
    return (
      <section className="auth">
        <form className="form" action="/api/auth/customer" method="post">
          <span className="eyebrow">YAS ACCOUNT</span>
          <h1>{title}</h1>
          {key === "register" && (
            <>
              <input name="name" placeholder="Name" required />
              <input name="phone" placeholder="Mobile number" required />
            </>
          )}
          <input name="email" type="email" placeholder="Email" required />
          <input name="password" type="password" placeholder="Password" minLength={8} required />
          <button className="button dark">{title}</button>
        </form>
      </section>
    );

  if (policies[key])
    return (
      <StorefrontInfoPage
        eyebrow="YAS / CUSTOMER CARE"
        title={title}
        description={policyDescriptions[key]}
        updated="Last updated 10 August 2026"
        className="policy-page"
      >
        {policies[key].map((paragraph, index) => (
          <StorefrontInfoSection
            key={paragraph}
            number={String(index + 1).padStart(2, "0")}
            title={policySectionTitles[index]}
          >
            <p>{paragraph}</p>
          </StorefrontInfoSection>
        ))}
        <p className="storefront-info-note">Questions about this policy? Contact YAS customer support before placing your order.</p>
      </StorefrontInfoPage>
    );

  if (key === "faq")
    return (
      <StorefrontInfoPage
        eyebrow="YAS / CUSTOMER CARE"
        title={title}
        description="Straight answers about ordering, delivery, sizing, payments and returns."
        className="faq-page"
      >
        <div className="storefront-faq-list">
          {[
            ["When will my order arrive?", "Most orders arrive 5-10 business days after production."],
            ["Do you offer COD?", "COD is available for eligible PIN codes and may include a fee."],
            ["How do I choose a size?", "Use the product size guide and compare it with a T-shirt you own."],
            ["How can I track my order?", "Use your YAS order number on the Track Order page for the latest fulfilment status."],
            ["Can I change an order?", "Contact support immediately. Changes are not normally possible after production begins."],
            ["Are colours exactly as shown?", "Small variations can occur between screens and print batches."],
          ].map(([question, answer]) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </StorefrontInfoPage>
    );

  if (key === "size-guide")
    return (
      <StorefrontInfoPage
        eyebrow="YAS / FIT GUIDE"
        title={title}
        description="Find your preferred YAS fit by comparing these garment measurements with a T-shirt you already own."
        updated="Measurements are approximate and shown in inches"
        className="size-guide-page"
      >
        <StorefrontInfoSection number="01" title="Oversized T-shirt measurements">
          <div className="storefront-size-table-wrap">
            <table className="storefront-size-table">
              <thead><tr><th>Size</th><th>Chest</th><th>Length</th><th>Shoulder</th></tr></thead>
              <tbody>
                {[["XS", "40", "27", "19"], ["S", "42", "28", "20"], ["M", "44", "29", "21"], ["L", "46", "30", "22"], ["XL", "48", "31", "23"], ["XXL", "50", "32", "24"]].map((row) => (
                  <tr key={row[0]}>{row.map((value) => <td key={value}>{value}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </StorefrontInfoSection>
        <StorefrontInfoSection number="02" title="How to measure">
          <p>Lay a similar T-shirt flat. Measure chest from underarm to underarm and double it, length from shoulder to hem, and shoulder from seam to seam.</p>
        </StorefrontInfoSection>
        <p className="storefront-info-note">For a relaxed streetwear silhouette, choose your regular size. Size down for a closer fit.</p>
      </StorefrontInfoPage>
    );

  if (key === "contact")
    return (
      <StorefrontInfoPage
        eyebrow="YAS / SUPPORT"
        title="Contact Us"
        description="Questions about an order, product or fit? Send the YAS team a message."
        className="contact-page"
        aside={<><span className="eyebrow">CUSTOMER SUPPORT</span><h2>We are here to help.</h2><p>Use this secure form to contact YAS. Include your order number when asking about an existing purchase.</p>{publicContact?.email?<p><a href={publicContact.emailHref} target="_blank" rel="noopener noreferrer" aria-label="Email YAS support">{publicContact.email}</a></p>:null}{publicContact?.phone?<p><a href={publicContact.phoneHref}>{publicContact.phoneDisplay}</a> <a href={publicContact.whatsappHref} target="_blank" rel="noopener noreferrer" aria-label="Chat with YAS on WhatsApp">WhatsApp</a></p>:null}{publicSettings?.addressLine1?<p>{[publicSettings.addressLine1,publicSettings.addressLine2,publicSettings.city,publicSettings.state,publicSettings.pinCode,publicSettings.country].filter(Boolean).join(", ")}</p>:null}</>}
      >
        <form className="storefront-contact-form" action="/api/contact" method="post">
          <div className="storefront-form-row"><label>Name<input name="name" autoComplete="name" required /></label><label>Email<input name="email" type="email" autoComplete="email" required /></label></div>
          <label>Subject<input name="subject" required /></label>
          <label>How can we help?<textarea name="message" rows={7} required /></label>
          <button className="button light">Send message</button>
        </form>
      </StorefrontInfoPage>
    );

  if (key === "track-order")
    return (
      <StorefrontInfoPage
        eyebrow="YAS / DELIVERY"
        title={title}
        description="Enter your YAS order number and contact detail to see the latest fulfilment and courier status."
        className="track-order-page"
      >
        <CustomerOrderTracker />
      </StorefrontInfoPage>
    );

  if (key === "faq")
    return (
      <article className="legal">
        <h1>{title}</h1>
        {[
          ["When will my order arrive?", "Most orders arrive 5–10 business days after production."],
          ["Do you offer COD?", "COD is available for eligible PIN codes and may include a fee."],
          ["How do I choose a size?", "Use the product size guide and compare it with a T-shirt you own."],
        ].map(([q, a]) => (
          <details key={q} open>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </article>
    );

  if (key === "contact")
    return (
      <section className="auth">
        <form className="form" action="/api/contact" method="post">
          <h1>{title}</h1>
          <input name="name" placeholder="Name" required />
          <input name="email" type="email" placeholder="Email" required />
          <input name="subject" placeholder="Subject" required />
          <textarea name="message" placeholder="How can we help?" required />
          <button className="button dark">Send message</button>
        </form>
      </section>
    );

  return (
    <article className="legal">
      <span className="eyebrow">YAS</span>
      <h1>{title}</h1>
      <p>
        {key === "about"
          ? "YAS is an independent Indian print-on-demand streetwear brand for people who refuse to disappear into the crowd."
          : key === "track-order"
          ? "Enter your YAS order number and delivery mobile number to view its latest fulfilment and courier status."
          : "This secure account area connects to your customer profile, saved addresses, order history, invoices and shipment tracking."}
      </p>
      {key === "track-order" && (
        <form className="form">
          <input placeholder="Order number" />
          <input placeholder="Mobile number" />
          <button className="button dark">Track order</button>
        </form>
      )}
    </article>
  );
}
