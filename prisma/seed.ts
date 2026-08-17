import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";

const db = new PrismaClient();

const names = [
  "Look Deeper Graphic T-Shirt",
  "Eyes Never Lie T-Shirt",
  "Silent Power Oversized Tee",
  "Midnight Attitude T-Shirt",
  "Black Vision Graphic Tee",
  "Fearless Soul Oversized Tee",
  "Urban Mystery T-Shirt",
  "Born Different Graphic Tee",
  "No Limits Streetwear Tee",
  "Unseen Energy Oversized T-Shirt",
  "Stay Bold Classic Tee",
  "Dark Vision Women’s T-Shirt",
];
const prices = [799, 699, 1099, 899, 799, 1199, 749, 849, 949, 1299, 599, 899];
const slug = (s: string) =>
  s.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

async function main() {
  const categories = await Promise.all(
    [
      ["Men", "men"],
      ["Women", "women"],
      ["Oversized T-Shirts", "oversized-t-shirts"],
    ].map(([name, slug]) =>
      db.category.upsert({
        where: { slug },
        update: {},
        create: { name, slug, description: "Editable demo category" },
      })
    )
  );

  for (let i = 0; i < names.length; i++) {
    const cat = i === 11 ? categories[1] : names[i].includes("Oversized") ? categories[2] : categories[0];
    const product = await db.product.upsert({
      where: { slug: slug(names[i]) },
      update: {},
      create: {
        title: names[i],
        slug: slug(names[i]),
        description: "EDITABLE DEMO CONTENT — Premium YAS streetwear product.",
        categoryId: cat.id,
        price: prices[i],
        salePrice: i % 3 === 0 ? prices[i] - 100 : null,
        sku: `BXJ-${String(i + 1).padStart(3, "0")}`,
        hsnCode: "6109",
        gstRate: 5,
        fabric: "240 GSM combed cotton",
        printMethod: "DTG",
        careInstructions: "Cold wash inside out; do not iron on print.",
        sizeGuide: { S: 38, M: 40, L: 42, XL: 44, XXL: 46 },
        status: "ACTIVE",
        featured: i < 4,
        newArrival: i % 2 === 0,
        bestSeller: i % 3 === 0,
        demoContent: true,
        images: {
          create: [
            {
              url: `/products/product-${(i % 4) + 1}.svg`,
              alt: `${names[i]} editable demo image`,
              sortOrder: 0,
            },
          ],
        },
      },
    });

    for (const size of ["S", "M", "L", "XL", "XXL"]) {
      await db.productVariant.upsert({
        where: { sku: `${product.sku}-${size}-BLK` },
        update: {},
        create: {
          productId: product.id,
          size,
          colour: "Black",
          sku: `${product.sku}-${size}-BLK`,
          qikinkSku: `DEMO-QK-${i + 1}-${size}`,
          stock: 25,
          inStock: true,
        },
      });
    }

    if (i < 3) {
      await db.review.create({
        data: {
          productId: product.id,
          authorName: ["Aarav", "Meera", "Kabir"][i],
          rating: 5,
          title: "Demo review",
          body: [
            "Strong fit and a bold print.",
            "Premium feel, easy everyday styling.",
            "The oversized silhouette is on point.",
          ][i],
          approved: true,
          demoContent: true,
        },
      });
    }
  }

  await db.coupon.upsert({
    where: { code: "ATTITUDE10" },
    update: {},
    create: {
      code: "ATTITUDE10",
      type: "PERCENT",
      value: 10,
      minOrder: 999,
      maxDiscount: 250,
      startsAt: new Date("2025-01-01"),
      endsAt: new Date("2030-12-31"),
      usageLimit: 1000,
    },
  });

  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (adminEmail && adminPassword) {
    if (adminPassword.length < 12) throw new Error("ADMIN_PASSWORD must contain at least 12 characters when provisioning an admin.");
    const pwd = await hash(adminPassword, 12);
    await db.adminUser.upsert({
      where: { email: adminEmail },
      update: {},
      create: { email: adminEmail, name: "YAS Administrator", password: pwd, passwordHash: pwd, role: "SUPER_ADMIN" },
    });
  } else {
    console.warn("Admin provisioning skipped: set both ADMIN_EMAIL and a strong ADMIN_PASSWORD.");
  }

  for (const [slugValue, title] of [
    ["shipping-policy", "Shipping Policy"],
    ["returns-refunds", "Return and Refund Policy"],
    ["cancellation-policy", "Cancellation Policy"],
    ["privacy-policy", "Privacy Policy"],
    ["terms-conditions", "Terms and Conditions"],
  ]) {
    await db.policyPage.upsert({
      where: { slug: slugValue },
      update: {},
      create: {
        slug: slugValue,
        title,
        content: "Editable demo policy content. Review before launch.",
      },
    });
  }

  console.log("Seeded 12 editable demo products, variants, testimonials, coupon, policies and admin.");
}

main().finally(() => db.$disconnect());
