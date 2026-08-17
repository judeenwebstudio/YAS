import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";

function getCloudinaryConfig() {
  let cloudName = (process.env.CLOUDINARY_CLOUD_NAME || "").trim().replace(/^["']|["']$/g, "");
  let apiKey = (process.env.CLOUDINARY_API_KEY || "").trim().replace(/^["']|["']$/g, "");
  let apiSecret = (process.env.CLOUDINARY_API_SECRET || "").trim().replace(/^["']|["']$/g, "");

  if ((!cloudName || !apiKey || !apiSecret) && process.env.CLOUDINARY_URL) {
    try {
      const rawUrl = process.env.CLOUDINARY_URL.trim();
      const url = new URL(rawUrl);
      if (url.protocol === "cloudinary:") {
        apiKey = apiKey || decodeURIComponent(url.username);
        apiSecret = apiSecret || decodeURIComponent(url.password);
        cloudName = cloudName || url.hostname;
      }
    } catch {}
  }

  return { cloudName, apiKey, apiSecret };
}

export async function GET(request: Request) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  const url = new URL(request.url);
  const isDiagnostics = url.searchParams.get("diagnostics") === "true";

  if (isDiagnostics) {
    return NextResponse.json({
      cloudName,
      hasApiKey: Boolean(apiKey),
      hasApiSecret: Boolean(apiSecret),
      targetFolder: "blackxju/products",
      uploadEndpoint: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    });
  }

  return NextResponse.json({
    configured: Boolean(cloudName && apiKey && apiSecret),
    cloudName,
    hasApiKey: Boolean(apiKey),
    hasApiSecret: Boolean(apiSecret),
  });
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { fileType, fileSize, folder = "products" } = await request.json();

    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!fileType || !allowedTypes.includes(fileType.toLowerCase())) {
      return NextResponse.json(
        { error: "Invalid file type. Only JPG, JPEG, PNG, and WebP images are allowed." },
        { status: 400 }
      );
    }

    if (typeof fileSize === "number" && fileSize > 8_000_000) {
      return NextResponse.json(
        { error: "File size exceeds maximum limit of 8 MB per image." },
        { status: 400 }
      );
    }

    const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();

    console.log("[Cloudinary Diagnostics]", {
      cloudName,
      hasApiKey: Boolean(apiKey),
      hasApiSecret: Boolean(apiSecret),
      folderRequested: folder,
    });

    if (!cloudName || !apiKey || !apiSecret) {
      return NextResponse.json(
        { error: "Cloudinary credentials (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) are missing or incomplete on the server." },
        { status: 503 }
      );
    }

    const safeFolder = ["products", "logos", "banners"].includes(folder)
      ? `blackxju/${folder}`
      : "blackxju/products";

    const timestamp = Math.floor(Date.now() / 1000);
    const signature = createHash("sha1")
      .update(`folder=${safeFolder}&timestamp=${timestamp}${apiSecret}`)
      .digest("hex");

    return NextResponse.json({
      signature,
      timestamp,
      folder: safeFolder,
      apiKey,
      cloudName,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to generate upload signature" },
      { status: 400 }
    );
  }
}
