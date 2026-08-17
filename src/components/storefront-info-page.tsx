import type { ReactNode } from "react";

type StorefrontInfoPageProps = {
  eyebrow: string;
  title: string;
  description: string;
  updated?: string;
  children: ReactNode;
  aside?: ReactNode;
  className?: string;
};

export function StorefrontInfoPage({
  eyebrow,
  title,
  description,
  updated,
  children,
  aside,
  className,
}: StorefrontInfoPageProps) {
  return (
    <article className={["storefront-info-page", className].filter(Boolean).join(" ")}>
      <header className="storefront-info-hero">
        <div>
          <span className="eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
          <p>{description}</p>
          {updated && <time>{updated}</time>}
        </div>
      </header>
      <div className={`storefront-info-layout${aside ? " has-aside" : ""}`}>
        <div className="storefront-info-content">{children}</div>
        {aside && <aside className="storefront-info-aside">{aside}</aside>}
      </div>
    </article>
  );
}

export function StorefrontInfoSection({
  number,
  title,
  children,
}: {
  number?: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="storefront-info-section">
      {number && <span>{number}</span>}
      <div>
        <h2>{title}</h2>
        {children}
      </div>
    </section>
  );
}
