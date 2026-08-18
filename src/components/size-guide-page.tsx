"use client";

import { useState } from "react";
import Link from "next/link";
import { Ruler, Info, ArrowRight, CheckCircle2 } from "lucide-react";
import type { PublicSiteSettings } from "@/lib/site-settings";
import type { getPublicContactLinks } from "@/lib/public-contact";

interface SizeGuidePageProps {
  settings?: PublicSiteSettings | null;
  contact?: ReturnType<typeof getPublicContactLinks> | null;
}

// Confirmed chest size measurements from YAS product catalog schema (in inches)
const standardSizeChart = [
  { size: "XS", chestIn: 36, fitNote: "Tailored / Slim fit" },
  { size: "S", chestIn: 38, fitNote: "Standard streetwear fit" },
  { size: "M", chestIn: 40, fitNote: "Regular comfortable fit" },
  { size: "L", chestIn: 42, fitNote: "Relaxed streetwear fit" },
  { size: "XL", chestIn: 44, fitNote: "Loose / Oversized fit" },
  { size: "XXL", chestIn: 46, fitNote: "Extra relaxed fit" },
];

export function SizeGuidePage({ settings, contact }: SizeGuidePageProps) {
  const [unit, setUnit] = useState<"in" | "cm">("in");

  const supportEmail = settings?.supportEmail || contact?.email || "yaspod2004@gmail.com";
  const supportEmailHref = contact?.emailHref || `mailto:${supportEmail}`;

  const convertVal = (inches: number) => {
    if (unit === "cm") {
      return (inches * 2.54).toFixed(1);
    }
    return String(inches);
  };

  return (
    <article className="yas-size-page">
      {/* 1. HERO SECTION */}
      <section className="yas-size-hero">
        <span className="eyebrow">YAS / FIT GUIDE</span>
        <h1 className="yas-size-title">FIND YOUR FIT.</h1>
        <p className="yas-size-desc">
          Use the measurements below to choose the YAS size that fits you best.
        </p>

        <div className="yas-size-hero-note">
          <Info className="note-icon" aria-hidden="true" />
          <p>
            Measurements may vary slightly by product. Always check the product-specific size information where available.
          </p>
        </div>
      </section>

      {/* 2. OVERSIZED FIT EXPLANATION */}
      <section className="yas-size-fit-note-card">
        <span className="eyebrow red">FIT NOTE</span>
        <h2>OVERSIZED MEANS RELAXED.</h2>
        <p>
          Some YAS styles are intentionally designed with a relaxed or oversized fit. If you prefer a closer fit, review the product-specific measurements carefully before selecting your size.
        </p>
      </section>

      {/* 3. SIZE TABLES FOR CATALOGUE CATEGORIES */}
      <section className="yas-size-tables-section">
        <div className="yas-size-table-header">
          <div>
            <h2>YAS GARMENT CHEST MEASUREMENTS</h2>
            <p className="sub-text">
              Garment measurements reflect the physical dimensions of the flat-laid garment.
            </p>
          </div>

          {/* UNIT TOGGLE (IN / CM) */}
          <div className="unit-toggle-wrap" role="group" aria-label="Measurement units">
            <span className="unit-label">Units:</span>
            <button
              type="button"
              className={`unit-btn ${unit === "in" ? "active" : ""}`}
              onClick={() => setUnit("in")}
              aria-pressed={unit === "in"}
            >
              Inches (in)
            </button>
            <button
              type="button"
              className={`unit-btn ${unit === "cm" ? "active" : ""}`}
              onClick={() => setUnit("cm")}
              aria-pressed={unit === "cm"}
            >
              Centimetres (cm)
            </button>
          </div>
        </div>

        {/* T-SHIRTS & GRAPHIC TEES CHART */}
        <div className="yas-size-category-block">
          <div className="category-badge">CATEGORY 01 · T-SHIRTS &amp; GRAPHIC TEES</div>
          <div className="storefront-size-table-wrap">
            <table className="storefront-size-table" aria-label="Standard T-Shirts size chart">
              <thead>
                <tr>
                  <th scope="col">Size</th>
                  <th scope="col">Chest ({unit === "in" ? "in" : "cm"})</th>
                  <th scope="col">Fit Silhouette</th>
                </tr>
              </thead>
              <tbody>
                {standardSizeChart.map((row) => (
                  <tr key={row.size}>
                    <td className="size-label">{row.size}</td>
                    <td className="measurement-val">
                      {convertVal(row.chestIn)} {unit}
                    </td>
                    <td className="fit-desc">{row.fitNote}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* OVERSIZED T-SHIRTS CATEGORY CHART */}
        <div className="yas-size-category-block">
          <div className="category-badge">CATEGORY 02 · OVERSIZED T-SHIRTS</div>
          <p className="category-desc">
            Designed with dropped shoulders and extra chest room for a true streetwear drop.
          </p>
          <div className="storefront-size-table-wrap">
            <table className="storefront-size-table" aria-label="Oversized T-Shirts size chart">
              <thead>
                <tr>
                  <th scope="col">Size</th>
                  <th scope="col">Chest ({unit === "in" ? "in" : "cm"})</th>
                  <th scope="col">Recommended Selection</th>
                </tr>
              </thead>
              <tbody>
                {standardSizeChart.map((row) => (
                  <tr key={`oversized-${row.size}`}>
                    <td className="size-label">{row.size}</td>
                    <td className="measurement-val">
                      {convertVal(row.chestIn)} {unit}
                    </td>
                    <td className="fit-desc">
                      {row.size === "S" || row.size === "M"
                        ? "Choose your standard size for intentional oversized drop"
                        : "Choose regular size or size down for closer body fit"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* PRODUCT SPECIFIC AVAILABILITY NOTICE */}
        <div className="yas-size-notice">
          <Ruler className="notice-icon" aria-hidden="true" />
          <p>
            Product-specific size measurements (such as length, shoulder, and sleeve) will be shown where available on individual product details.
          </p>
        </div>
      </section>

      {/* 4. GARMENT VS BODY MEASUREMENTS NOTE */}
      <section className="yas-size-measurement-note">
        <p>
          <strong>Garment vs. Body Measurements:</strong> Size charts may use garment measurements rather than body measurements. Please check the label shown with each chart.
        </p>
      </section>

      {/* 5. MEASUREMENT HELP / HOW TO MEASURE */}
      <section className="yas-size-how-to-measure">
        <span className="eyebrow">GUIDE</span>
        <h2>HOW TO MEASURE</h2>
        <p className="section-desc">
          Follow these simple guidelines to take accurate measurements.
        </p>

        <div className="yas-measure-grid">
          <article className="measure-card">
            <h3>CHEST</h3>
            <p>
              Measure around the fullest part of your chest, keeping the measuring tape level.
            </p>
          </article>

          <article className="measure-card">
            <h3>LENGTH</h3>
            <p>
              Measure from the highest point of the shoulder down to the bottom hem.
            </p>
          </article>

          <article className="measure-card">
            <h3>SHOULDER</h3>
            <p>
              Measure from one shoulder seam to the other across the back.
            </p>
          </article>

          <article className="measure-card">
            <h3>SLEEVE</h3>
            <p>
              Measure from the shoulder seam to the end of the sleeve cuff.
            </p>
          </article>
        </div>
      </section>

      {/* 6. CUSTOMER GUIDANCE / BETWEEN TWO SIZES */}
      <section className="yas-size-guidance">
        <div className="guidance-content">
          <span className="eyebrow">TIP</span>
          <h2>BETWEEN TWO SIZES?</h2>
          <p className="guidance-main">
            Compare the measurements with a similar garment you already own and choose the size closest to your preferred fit.
          </p>

          <ul className="guidance-list">
            <li>
              <CheckCircle2 className="check-icon" aria-hidden="true" />
              <span>Do not rely only on your usual brand size</span>
            </li>
            <li>
              <CheckCircle2 className="check-icon" aria-hidden="true" />
              <span>Product fits can vary between cuts and streetwear drops</span>
            </li>
            <li>
              <CheckCircle2 className="check-icon" aria-hidden="true" />
              <span>Review product-specific notes before ordering</span>
            </li>
          </ul>
        </div>
      </section>

      {/* 7. RETURNS WARNING */}
      <section className="yas-size-return-warning">
        <Info className="warning-icon" aria-hidden="true" />
        <div className="warning-text">
          <p>
            Please choose your size carefully. If the correct size you selected is delivered, customer-selected sizing issues may not qualify for a free return or exchange under the{" "}
            <Link href="/returns-refunds" className="warning-link">
              YAS Return &amp; Refund Policy <ArrowRight className="inline-arrow" />
            </Link>
            .
          </p>
        </div>
      </section>

      {/* 8. CONTACT CTA */}
      <section className="yas-size-cta-section">
        <span className="eyebrow">SUPPORT</span>
        <h2>NEED HELP CHOOSING?</h2>
        <p className="cta-desc">
          Contact YAS support before placing your order if you need help understanding a size chart.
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
      </section>
    </article>
  );
}

