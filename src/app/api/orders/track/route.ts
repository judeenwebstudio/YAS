import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCustomerSession } from "@/lib/customer-auth";
import { rateLimit } from "@/lib/security";

export async function POST(request: Request) {
  try {
    const ip = (request.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();
    if (!rateLimit(`track:${ip}`, 10, 60_000)) return NextResponse.json({ error: "Too many tracking attempts." }, { status: 429 });
    const { orderNumber, phoneOrEmail } = await request.json();

    if (!orderNumber || typeof orderNumber !== "string") {
      return NextResponse.json({ error: "Order number is required." }, { status: 400 });
    }

    const cleanOrderNumber = orderNumber.trim().toUpperCase();

    const order = await db.order.findFirst({
      where: {
        orderNumber: {
          equals: cleanOrderNumber,
          mode: "insensitive",
        },
      },
      include: {
        items: true,
        fulfilments: {
          where: { provider: "QIKINK" },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
        shipment: true,
      },
    });

    if (!order) {
      return NextResponse.json({ error: "No order found matching this order number." }, { status: 404 });
    }

    const session = await getCustomerSession();
    const ownedByCustomer = Boolean(session && order.customerId === session.customerId);
    if (!ownedByCustomer && (!phoneOrEmail || typeof phoneOrEmail !== "string" || phoneOrEmail.trim() === "")) {
      return NextResponse.json({ error: "Phone number or email is required to verify this order." }, { status: 400 });
    }
    if (!ownedByCustomer && phoneOrEmail && typeof phoneOrEmail === "string") {
      const query = phoneOrEmail.trim().toLowerCase();
      const matchEmail = order.email.toLowerCase() === query;
      const matchPhone = order.phone.replaceAll(/\D/g, "").endsWith(query.replaceAll(/\D/g, ""));

      if (!matchEmail && !matchPhone) {
        return NextResponse.json(
          { error: "Phone number or email does not match order records." },
          { status: 403 }
        );
      }
    }

    const fulfilment = order.fulfilments[0] || null;
    const shipment = order.shipment || null;

    const cancelled = order.status === "CANCELLED";
    const fulfilmentStatus = cancelled ? "CANCELLED" : fulfilment?.status || "NOT_SUBMITTED";

    return NextResponse.json({
      success: true,
      orderNumber: order.orderNumber,
      createdAt: order.createdAt,
      orderStatus: order.status,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      fulfilmentStatus,
      rawProviderStatus: cancelled ? null : fulfilment?.rawProviderStatus || null,
      trackingNumber: cancelled ? null : shipment?.trackingNumber || null,
      trackingUrl: cancelled ? null : shipment?.trackingUrl || null,
      courier: cancelled ? null : shipment?.courier || null,
      lastSyncAt: fulfilment?.lastSyncAt || null,
      items: order.items.map((i) => ({
        id: i.id,
        title: i.title,
        quantity: i.quantity,
        sku: i.sku,
      })),
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to track order." },
      { status: 500 }
    );
  }
}
