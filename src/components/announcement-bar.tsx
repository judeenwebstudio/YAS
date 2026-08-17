"use client";

import { usePathname } from "next/navigation";
import { normalizeIndianPhone } from "@/lib/public-contact";

export function AnnouncementBar() {
  const pathname = usePathname();

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <div className="announcement">
      FREE SHIPPING ABOVE ₹999 • MADE FOR INDIA
    </div>
  );
}

export function StorefrontWhatsApp({ whatsappNumber: configuredNumber }: { whatsappNumber?: string }) {
  const pathname = usePathname();
  const whatsappNumber = normalizeIndianPhone(configuredNumber);

  if (pathname?.startsWith("/admin") || !whatsappNumber) {
    return null;
  }

  return (
    <a
      className="whatsapp"
      href={`https://wa.me/${whatsappNumber}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with YAS on WhatsApp"
    >
      <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true">
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414-.074-.124-.272-.198-.57-.347z"/>
        <path d="M12 0C5.373 0 0 5.373 0 12c0 2.119.553 4.11 1.519 5.84L0 24l6.337-1.484c1.674.908 3.593 1.484 5.663 1.484 6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.85 0-3.585-.506-5.078-1.389l-.364-.216-3.766.882.903-3.669-.236-.378A9.957 9.957 0 012 12c0-5.514 4.486-10 10-10s10 4.486 10 10-4.486 10-10 10z"/>
      </svg>
    </a>
  );
}
