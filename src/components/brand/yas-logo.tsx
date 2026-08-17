import Image from "next/image";
import { BRAND } from "@/lib/brand";

type YasLogoProps = {
  variant?: "dark" | "light";
  size?: "header" | "mobile" | "admin" | "footer" | "email";
  className?: string;
};

const widths = { header: 164, mobile: 132, admin: 148, footer: 176, email: 150 };

export function YasLogo({ variant = "dark", size = "header", className }: YasLogoProps) {
  const width = widths[size];

  return (
    <Image
      className={["yas-logo-image", className].filter(Boolean).join(" ")}
      src={BRAND.assets.logo}
      alt="YAS – Wear Your Attitude"
      width={width}
      height={Math.round(width * (495 / 1340))}
      data-variant={variant}
      sizes={`${width}px`}
    />
  );
}
