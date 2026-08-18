"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Search, ChevronDown, X, ArrowRight } from "lucide-react";
import type { PublicSiteSettings } from "@/lib/site-settings";
import type { getPublicContactLinks } from "@/lib/public-contact";

interface FaqPageProps {
  settings?: PublicSiteSettings | null;
  contact?: ReturnType<typeof getPublicContactLinks> | null;
}

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

interface FaqCategory {
  category: string;
  items: FaqItem[];
}

const faqData: FaqCategory[] = [
  {
    category: "ORDERS",
    items: [
      {
        id: "orders-1",
        question: "How do I place an order?",
        answer:
          "Browse YAS products, choose your preferred product, size, colour and quantity, add it to your cart, and complete checkout using an available payment method.",
      },
      {
        id: "orders-2",
        question: "Can I change my order after placing it?",
        answer:
          "Changes may be possible only before production or fulfilment progresses. Contact YAS immediately if you need to update your order. Once printing or production has started, changes may no longer be possible.",
      },
      {
        id: "orders-3",
        question: "Can I cancel my order?",
        answer:
          "Cancellation requests should be raised as soon as possible. Because many YAS products are made-to-order, cancellation cannot be guaranteed once printing, production, packing or dispatch has started.",
      },
    ],
  },
  {
    category: "PAYMENTS",
    items: [
      {
        id: "payments-1",
        question: "What payment methods do you accept?",
        answer:
          "YAS may support online payment methods and Cash on Delivery where available. Available payment options will be shown during checkout.",
      },
      {
        id: "payments-2",
        question: "Is Cash on Delivery available?",
        answer:
          "COD may be available for eligible orders and serviceable PIN codes. Availability can vary based on location, order value and courier support.",
      },
      {
        id: "payments-3",
        question: "Do you store my card or UPI PIN?",
        answer:
          "No. YAS does not ask customers to provide UPI PINs, card PINs, CVVs, OTPs or internet-banking passwords directly.",
      },
    ],
  },
  {
    category: "SHIPPING & DELIVERY",
    items: [
      {
        id: "shipping-1",
        question: "How long does order processing take?",
        answer:
          "Most made-to-order YAS products are generally processed and dispatched within approximately 2–3 business days, although this may vary during holidays, high-volume periods or operational delays.",
      },
      {
        id: "shipping-2",
        question: "How long does delivery take?",
        answer:
          "Delivery time depends on the customer location, courier partner and PIN code serviceability. Estimated delivery timelines may vary after dispatch.",
      },
      {
        id: "shipping-3",
        question: "Do you deliver across India?",
        answer:
          "YAS ships to serviceable locations across India. Delivery availability depends on courier and PIN code coverage.",
      },
      {
        id: "shipping-4",
        question: "How do I track my order?",
        answer:
          "Once your order is dispatched, tracking information may be available through your YAS account, tracking page, email or other supported communication channels.",
      },
      {
        id: "shipping-5",
        question: "Why is my order delayed?",
        answer:
          "Delays may occur because of weather, courier network issues, holidays, remote delivery locations, incorrect address details or other circumstances beyond our reasonable control.",
      },
    ],
  },
  {
    category: "RETURNS & REFUNDS",
    items: [
      {
        id: "returns-1",
        question: "What should I do if I receive a damaged or defective product?",
        answer:
          "Contact YAS within 7 days of delivery with your Order ID, clear product photos, packaging photos and an unboxing video where available.",
      },
      {
        id: "returns-2",
        question: "What happens if I receive the wrong product?",
        answer:
          "If YAS sends the wrong product, size, colour or design compared with your confirmed order, contact us within 7 days of delivery with supporting evidence. Once verified, an appropriate replacement or other remedy may be provided.",
      },
      {
        id: "returns-3",
        question: "Can I return a product if I selected the wrong size?",
        answer:
          "If the correct size you selected was delivered, the order is generally not eligible for a free return or exchange. Please check the size guide carefully before placing your order.",
      },
      {
        id: "returns-4",
        question: "Can I return a product because I changed my mind?",
        answer:
          "Made-to-order products are generally not eligible for free returns or refunds due to change of mind, personal preference or incorrect customer-selected size or colour.",
      },
      {
        id: "returns-5",
        question: "When will I receive my refund?",
        answer:
          "Once an eligible refund is approved and initiated by YAS, the time taken to reflect depends on the payment provider, bank or payment method.",
      },
    ],
  },
  {
    category: "MADE-TO-ORDER",
    items: [
      {
        id: "mto-1",
        question: "What does made-to-order mean?",
        answer:
          "Many YAS products are produced after an order is placed rather than being held as ready stock.",
      },
      {
        id: "mto-2",
        question: "Why does YAS use a made-to-order model?",
        answer:
          "It allows YAS to offer fresh designs while reducing unnecessary inventory and overproduction.",
      },
      {
        id: "mto-3",
        question: "Does made-to-order affect cancellation or returns?",
        answer:
          "Yes. Because production may begin shortly after an order is confirmed, cancellations are time-sensitive and non-defective products may have limited return eligibility.",
      },
    ],
  },
  {
    category: "SIZE & PRODUCT",
    items: [
      {
        id: "size-1",
        question: "How do I choose the correct size?",
        answer:
          "Use the YAS Size Guide before ordering and compare the listed measurements with a garment that fits you comfortably.",
      },
      {
        id: "size-2",
        question: "Will product colours look exactly the same as on my screen?",
        answer:
          "We aim to display colours accurately, but slight differences may occur because of screen settings, fabric and printing processes.",
      },
      {
        id: "size-3",
        question: "Can there be small printing variations?",
        answer:
          "Minor variations in print placement, colour or fabric texture may occur as part of normal printing and manufacturing tolerances.",
      },
    ],
  },
  {
    category: "ACCOUNT & SUPPORT",
    items: [
      {
        id: "account-1",
        question: "Do I need an account to place an order?",
        answer:
          "You can place an order using guest checkout or by creating/logging into your YAS customer account.",
      },
      {
        id: "account-2",
        question: "I forgot my password. What should I do?",
        answer:
          "Use the Forgot Password link on the login page to enter your email address and receive password reset instructions.",
      },
      {
        id: "account-3",
        question: "How can I contact YAS?",
        answer:
          "Email: yaspod2004@gmail.com (or our official customer support channels available on the Contact page).",
      },
      {
        id: "account-4",
        question: "What information should I include when contacting support?",
        answer:
          "Include your Order ID, registered email or phone number, and a clear description of the issue.",
      },
    ],
  },
];

export function FaqPage({ settings, contact }: FaqPageProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [openItems, setOpenItems] = useState<Record<string, boolean>>({});

  const supportEmail = settings?.supportEmail || contact?.email || "yaspod2004@gmail.com";
  const supportEmailHref = contact?.emailHref || `mailto:${supportEmail}`;

  const toggleItem = (id: string) => {
    setOpenItems((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filteredData = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return faqData;

    return faqData
      .map((cat) => ({
        ...cat,
        items: cat.items.filter(
          (item) =>
            item.question.toLowerCase().includes(term) ||
            item.answer.toLowerCase().includes(term)
        ),
      }))
      .filter((cat) => cat.items.length > 0);
  }, [searchTerm]);

  return (
    <article className="yas-faq-page">
      {/* 1. HERO SECTION */}
      <section className="yas-faq-hero">
        <span className="eyebrow">YAS / SUPPORT</span>
        <h1 className="yas-faq-title">FREQUENTLY ASKED QUESTIONS.</h1>
        <p className="yas-faq-desc">
          Everything you need to know about YAS orders, shipping, returns, sizing and more.
        </p>

        {/* 2. FAQ CLIENT-SIDE SEARCH BAR */}
        <div className="yas-faq-search-wrap">
          <Search className="search-icon" aria-hidden="true" />
          <input
            type="text"
            className="yas-faq-search-input"
            placeholder="Search FAQs..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label="Search FAQs"
          />
          {searchTerm && (
            <button
              type="button"
              className="clear-btn"
              onClick={() => setSearchTerm("")}
              aria-label="Clear FAQ search"
            >
              <X className="clear-icon" />
            </button>
          )}
        </div>
      </section>

      {/* 3. ACCORDION FAQ CONTENT */}
      <section className="yas-faq-content">
        {filteredData.length > 0 ? (
          filteredData.map((group) => (
            <div key={group.category} className="yas-faq-group">
              <h2 className="yas-faq-category-title">{group.category}</h2>
              <div className="yas-faq-accordion-list">
                {group.items.map((item) => {
                  const isOpen = searchTerm ? true : Boolean(openItems[item.id]);

                  return (
                    <div
                      key={item.id}
                      className={`yas-faq-item ${isOpen ? "open" : ""}`}
                    >
                      <button
                        type="button"
                        className="yas-faq-question-btn"
                        onClick={() => toggleItem(item.id)}
                        aria-expanded={isOpen}
                        aria-controls={`faq-answer-${item.id}`}
                      >
                        <span className="question-text">{item.question}</span>
                        <span className="toggle-icon-wrap" aria-hidden="true">
                          <ChevronDown className="chevron-icon" />
                        </span>
                      </button>
                      {isOpen && (
                        <div
                          id={`faq-answer-${item.id}`}
                          className="yas-faq-answer-panel"
                          role="region"
                        >
                          <p>{item.answer}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        ) : (
          <div className="yas-faq-empty">
            <h3>No matching questions found</h3>
            <p>We couldn&apos;t find any FAQs for &ldquo;{searchTerm}&rdquo;.</p>
            <button
              type="button"
              className="button outline"
              onClick={() => setSearchTerm("")}
            >
              Clear search filter
            </button>
          </div>
        )}
      </section>

      {/* 4. POLICY LINKS SECTION */}
      <section className="yas-faq-policies-section">
        <h3>Need more details?</h3>
        <p className="policies-desc">
          Review our complete store policies for full information on processing, returns, and terms.
        </p>
        <div className="yas-faq-policy-links">
          <Link href="/shipping-policy" className="policy-link">
            Shipping Policy <ArrowRight className="link-arrow" />
          </Link>
          <Link href="/returns-refunds" className="policy-link">
            Return and Refund Policy <ArrowRight className="link-arrow" />
          </Link>
          <Link href="/cancellation-policy" className="policy-link">
            Cancellation Policy <ArrowRight className="link-arrow" />
          </Link>
          <Link href="/privacy-policy" className="policy-link">
            Privacy Policy <ArrowRight className="link-arrow" />
          </Link>
          <Link href="/terms-conditions" className="policy-link">
            Terms and Conditions <ArrowRight className="link-arrow" />
          </Link>
        </div>
      </section>

      {/* 5. CONTACT / STILL NEED HELP CTA */}
      <section className="yas-faq-cta-section">
        <span className="eyebrow">SUPPORT</span>
        <h2>STILL NEED HELP?</h2>
        <p className="cta-desc">
          Our support team is here to help with your YAS order.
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
