import { z } from "zod";

export const checkoutSchema = z.object({
  fullName: z.string().min(2).max(100),
  phone: z.string().regex(/^[6-9]\d{9}$/),
  email: z.string().email(),
  address: z.string().min(5).max(250),
  landmark: z.string().max(120).optional(),
  city: z.string().min(2).max(80),
  state: z.string().min(2).max(80),
  pinCode: z.string().regex(/^\d{6}$/),
  notes: z.string().max(500).optional(),
  paymentMethod: z.enum(["COD", "RAZORPAY"]),
  couponCode: z.string().max(30).optional(),
  items: z.array(
    z.object({
      productId: z.string().min(1),
      variantId: z.string().min(1),
      quantity: z.number().int().min(1).max(10),
    })
  ).min(1),
});

export const directCheckoutSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().min(1),
  quantity: z.number().int().min(1).max(10),
  idempotencyKey: z.string().uuid(),
  fullName: z.string().min(2).max(100),
  phone: z.string().regex(/^[6-9]\d{9}$/),
  email: z.string().email(),
  addressLine1: z.string().min(5).max(250),
  addressLine2: z.string().max(250).optional(),
  city: z.string().min(2).max(80),
  state: z.string().min(2).max(80),
  pinCode: z.string().regex(/^\d{6}$/),
  notes: z.string().max(500).optional(),
  paymentMethod: z.literal("COD"),
  couponCode: z.string().trim().max(30).optional(),
});

export const directCheckoutQuoteSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().min(1),
  quantity: z.number().int().min(1).max(10),
  pinCode: z.string().regex(/^\d{6}$/),
  couponCode: z.string().trim().max(30).optional(),
});

export const productSchema = z.object({
  title: z.string().min(3, "Product Title must be at least 3 characters").max(150, "Product Title cannot exceed 150 characters"),
  slug: z.string().min(2, "Slug is required").regex(/^[a-z0-9-]+$/, "Slug must contain only lowercase letters, numbers, and hyphens"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  categoryId: z.string().min(1, "Category is required"),
  price: z.number({ message: "Selling Price must be a valid number" }).positive("Selling Price must be greater than 0"),
  salePrice: z.number({ message: "Compare-at Price must be a valid number" }).positive("Compare-at Price must be greater than 0").optional().nullable(),
  sku: z.string().min(3, "SKU must be at least 3 characters"),
  hsnCode: z.string().min(4, "HSN Code must be at least 4 characters").default("6109"),
  gstRate: z.number().min(0).max(28).default(5),
  fulfillmentProvider: z.enum(["QIKINK", "GETPRINTX", "MANUAL"]).default("QIKINK"),
  getprintxProductId: z.string().optional().nullable(),
  getprintxDesignSku: z.string().optional().nullable(),
});
