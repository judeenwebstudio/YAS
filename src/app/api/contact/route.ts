import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sendContactAcknowledgement } from "@/lib/email";
import { rateLimit, sanitizeText } from "@/lib/security";

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") ?? "local";
  if (!rateLimit(`contact:${ip}`, 5, 3600000))
    return NextResponse.json({ error: "Too many messages" }, { status: 429 });

  const x = Object.fromEntries(await request.formData());
  const message = await db.contactMessage.create({
    data: {
      name: sanitizeText(String(x.name), 100),
      email: String(x.email),
      subject: sanitizeText(String(x.subject), 150),
      message: sanitizeText(String(x.message), 2000),
    },
  });

  // Send Contact Acknowledgement to customer (and notify admin if configured)
  sendContactAcknowledgement(message.name, message.email, message.subject || "Contact Form Inquiry", message.message).catch(
    (err) => {
      console.error("[Email Error] Failed to send contact acknowledgement:", err);
    }
  );

  return NextResponse.redirect(new URL("/contact?sent=1", request.url), 303);
}
