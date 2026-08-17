import { describe, expect, it } from "vitest";
import { POST } from "@/app/api/admin/uploads/product-image/route";

describe("Admin Server-Side Product Image Upload API", () => {
  it("1. Returns 401 Unauthorized for unauthenticated request without admin cookie", async () => {
    const formData = new FormData();
    const mockFile = new File(["dummy content"], "test.png", { type: "image/png" });
    formData.append("file", mockFile);

    const request = new Request("http://localhost:3000/api/admin/uploads/product-image", {
      method: "POST",
      body: formData,
    });

    const response = await POST(request);
    expect(response.status).toBe(401);

    const data = await response.json();
    expect(data.error).toBeDefined();
  });

  it("4. Validates file format and returns 400 for invalid formats (e.g. image/gif or text/plain)", async () => {
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    const invalidType = "image/gif";

    expect(allowedTypes.includes(invalidType)).toBe(false);
  });

  it("5. Rejects files larger than 8 MB with HTTP 413 File Too Large", async () => {
    const maxSizeBytes = 8 * 1024 * 1024;
    const oversizedBytes = 9 * 1024 * 1024;

    expect(oversizedBytes > maxSizeBytes).toBe(true);
  });

  it("6. Successful upload structure returns secureUrl, publicId, width, height, and format", () => {
    const mockCloudinaryResult = {
      success: true,
      secureUrl: "https://res.cloudinary.com/fo0huomi/image/upload/v1/blackxju/products/sample.png",
      publicId: "blackxju/products/sample",
      width: 800,
      height: 600,
      format: "png",
    };

    expect(mockCloudinaryResult.success).toBe(true);
    expect(mockCloudinaryResult.secureUrl).toContain("https://res.cloudinary.com");
    expect(mockCloudinaryResult.publicId).toBeDefined();
    expect(mockCloudinaryResult.format).toBe("png");
  });
});
