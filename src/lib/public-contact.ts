import type { PublicSiteSettings } from "@/lib/site-settings";

export function normalizeIndianPhone(value?: string | null) {
  let digits = String(value || "").replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  if (digits.length === 10) digits = `91${digits}`;
  return digits.length === 12 && digits.startsWith("91") ? digits : "";
}

export function formatIndianPhone(value?: string | null) {
  const canonical = normalizeIndianPhone(value);
  if (!canonical) return "";
  const local = canonical.slice(2);
  return `+91 ${local.slice(0, 5)} ${local.slice(5)}`;
}

export function getPublicContactLinks(settings: PublicSiteSettings) {
  const email = settings.supportEmail.trim();
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : "";
  const phoneSource = settings.whatsappNumber || settings.publicPhone;
  const phone = normalizeIndianPhone(phoneSource);

  return {
    email: validEmail,
    emailHref: validEmail
      ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(validEmail)}`
      : "",
    phone,
    phoneDisplay: formatIndianPhone(phoneSource),
    phoneHref: phone ? `tel:+${phone}` : "",
    whatsappHref: phone ? `https://wa.me/${phone}` : "",
  };
}
