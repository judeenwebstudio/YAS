export const BRAND = {
  name: "YAS",
  displayName: "Y A S",
  tagline: "Wear Your Attitude",
  description: "Premium Indian streetwear for men, women, couples and kids.",
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "",
  social: {
    instagram: process.env.NEXT_PUBLIC_INSTAGRAM_URL || "",
    facebook: process.env.NEXT_PUBLIC_FACEBOOK_URL || "",
    pinterest: process.env.NEXT_PUBLIC_PINTEREST_URL || "",
  },
  assets: {
    logo: "/branding/yas-logo.png",
    heroImage: "/hero/yas-premium-couple.png",
  },
} as const;
