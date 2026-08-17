import { describe, expect, it, beforeEach, afterEach, vi } from "vitest";
import {
  getQikinkSandboxToken,
  clearQikinkTokenCache,
  qikinkRateLimiter,
} from "@/lib/qikink";
import {
  QikinkInvalidCredentialsError,
  QikinkMalformedResponseError,
  QikinkRateLimitError,
  QikinkUnavailableError,
} from "@/lib/qikink-errors";
import {
  QikinkSandboxAdapter,
  QikinkLiveAdapter,
  getFulfilmentService,
  checkOrderEligibility,
  resolveOrderSkus,
  buildQikinkCreateOrderPayload,
  mapQikinkStatusToFulfilmentStatus,
  FulfilmentOrder,
  QikinkCreateOrderPayload,
} from "@/lib/fulfilment";

describe("Qikink Sandbox Authentication & Service Provider", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.QIKINK_CLIENT_ID = "927080745992466";
    process.env.QIKINK_CLIENT_SECRET = "test-secret-key-123";
    process.env.QIKINK_MODE = "sandbox";
    clearQikinkTokenCache();
    qikinkRateLimiter.reset();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("requests a new token using application/x-www-form-urlencoded and returns Accesstoken", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          ClientId: "927080745992466",
          Accesstoken: "mock-jwt-sandbox-access-token-12345",
          expires_in: 3600,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const token = await getQikinkSandboxToken();
    expect(token).toBe("mock-jwt-sandbox-access-token-12345");
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const [url, options] = fetchSpy.mock.calls[0];
    expect(url).toBe("https://sandbox.qikink.com/api/token");
    expect(options?.method).toBe("POST");
    expect((options?.headers as Record<string, string>)["Content-Type"]).toBe(
      "application/x-www-form-urlencoded"
    );

    const body = options?.body as string;
    expect(body).toContain("ClientId=927080745992466");
    expect(body).toContain("client_secret=test-secret-key-123");
  });

  it("caches the token and reuses it for subsequent requests without hitting API", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          ClientId: "927080745992466",
          Accesstoken: "mock-jwt-sandbox-access-token-cached",
          expires_in: 3600,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const token1 = await getQikinkSandboxToken();
    const token2 = await getQikinkSandboxToken();
    const token3 = await getQikinkSandboxToken();

    expect(token1).toBe("mock-jwt-sandbox-access-token-cached");
    expect(token2).toBe("mock-jwt-sandbox-access-token-cached");
    expect(token3).toBe("mock-jwt-sandbox-access-token-cached");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("throws QikinkInvalidCredentialsError when client credentials are missing or invalid", async () => {
    delete process.env.QIKINK_CLIENT_ID;
    await expect(getQikinkSandboxToken()).rejects.toThrow(QikinkInvalidCredentialsError);

    process.env.QIKINK_CLIENT_ID = "bad-client";
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response("Unauthorized", { status: 401 })
    );

    await expect(getQikinkSandboxToken()).rejects.toThrow(QikinkInvalidCredentialsError);
  });

  it("throws QikinkUnavailableError on network failure or server 500", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new Error("Network connection error"));
    await expect(getQikinkSandboxToken()).rejects.toThrow(QikinkUnavailableError);

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response("Server Error", { status: 500 })
    );
    await expect(getQikinkSandboxToken()).rejects.toThrow(QikinkUnavailableError);
  });

  it("throws QikinkMalformedResponseError when response JSON lacks Accesstoken", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ error: "No token field" }), { status: 200 })
    );
    await expect(getQikinkSandboxToken()).rejects.toThrow(QikinkMalformedResponseError);
  });

  it("enforces rate limit of 30 requests per minute", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(() =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            ClientId: "927080745992466",
            Accesstoken: "tok",
            expires_in: 3600,
          }),
          { status: 200 }
        )
      )
    );

    for (let i = 0; i < 30; i++) {
      clearQikinkTokenCache();
      await getQikinkSandboxToken();
    }

    clearQikinkTokenCache();
    await expect(getQikinkSandboxToken()).rejects.toThrow(QikinkRateLimitError);
  });

  it("returns QikinkSandboxAdapter when QIKINK_MODE is sandbox", () => {
    process.env.QIKINK_MODE = "sandbox";
    const service = getFulfilmentService();
    expect(service).toBeInstanceOf(QikinkSandboxAdapter);
  });

  it("requires explicit live enablement before constructing the live adapter", () => {
    process.env.QIKINK_MODE = "live";
    process.env.QIKINK_LIVE_ENABLED = "false";
    expect(() => getFulfilmentService()).toThrow("QIKINK_LIVE_ENABLED=true");
  });

  it("constructs the live adapter only with explicit HTTPS configuration", () => {
    process.env.QIKINK_MODE = "live";
    process.env.QIKINK_LIVE_ENABLED = "true";
    process.env.QIKINK_API_URL = "https://api.example-qikink.test";
    const service = getFulfilmentService();
    expect(service).toBeInstanceOf(QikinkLiveAdapter);
  });
});

describe("Qikink Order Rules & Payload Validation", () => {
  it("approves paid prepaid orders for submission", () => {
    const res = checkOrderEligibility({
      status: "CONFIRMED",
      paymentMethod: "RAZORPAY",
      paymentStatus: "PAID",
      codStatus: "NOT_APPLICABLE",
    });
    expect(res.eligible).toBe(true);
  });

  it("rejects unpaid prepaid orders", () => {
    const res = checkOrderEligibility({
      status: "PENDING",
      paymentMethod: "RAZORPAY",
      paymentStatus: "PENDING",
      codStatus: "NOT_APPLICABLE",
    });
    expect(res.eligible).toBe(false);
    expect(res.reason).toContain("not verified/paid");
  });

  it("approves admin-approved COD orders", () => {
    const res = checkOrderEligibility({
      status: "CONFIRMED",
      paymentMethod: "COD",
      paymentStatus: "PENDING",
      codStatus: "APPROVED",
    });
    expect(res.eligible).toBe(true);
  });

  it("rejects non-approved or rejected COD orders", () => {
    const pendingRes = checkOrderEligibility({
      status: "PENDING",
      paymentMethod: "COD",
      paymentStatus: "PENDING",
      codStatus: "PENDING_REVIEW",
    });
    expect(pendingRes.eligible).toBe(false);

    const rejectedRes = checkOrderEligibility({
      status: "CANCELLED",
      paymentMethod: "COD",
      paymentStatus: "PENDING",
      codStatus: "REJECTED",
    });
    expect(rejectedRes.eligible).toBe(false);
  });

  it("prevents duplicate submission if order already has an active externalOrderId", () => {
    const res = checkOrderEligibility({
      status: "CONFIRMED",
      paymentMethod: "RAZORPAY",
      paymentStatus: "PAID",
      codStatus: "NOT_APPLICABLE",
      fulfilments: [{ status: "SUBMITTED", externalOrderId: "QK-12345" }],
    });
    expect(res.eligible).toBe(false);
    expect(res.reason).toContain("already been submitted");
  });

  it("validates and resolves qikinkSku for line items", () => {
    const valid = resolveOrderSkus([
      { id: "1", title: "Graphic Tee", sku: "BXJ-TS-M", qikinkSku: "OLD-BASE", quantity: 2, variant: { qikinkSku: "QK-TS-M" } },
    ]);
    expect(valid.valid).toBe(true);
    expect(valid.items[0].qikinkSku).toBe("QK-TS-M");

    const missing = resolveOrderSkus([
      { id: "2", title: "Oversized Tee", sku: "BXJ-OV-L", qikinkSku: null, quantity: 1 },
    ]);
    expect(missing.valid).toBe(false);
    expect(missing.errorMessage).toContain("missing a verified Qikink My Products Store SKU");
  });

  it("builds official Qikink Create Order payload accurately", () => {
    const payload = buildQikinkCreateOrderPayload(
      {
        orderNumber: "BXJ-1001",
        paymentMethod: "RAZORPAY",
        total: 1299,
        shippingAddress: {
          fullName: "John Doe",
          address: "123 Street",
          city: "Mumbai",
          state: "Maharashtra",
          pinCode: "400001",
          phone: "9876543210",
        },
        email: "john@example.com",
        phone: "9876543210",
        fullName: "John Doe",
      },
      [
        {
          orderItemId: "item-1",
          title: "Graphic Tee",
          sku: "BXJ-TS-M",
          qikinkSku: "QK-TS-M",
          quantity: 2,
        },
      ]
    );

    expect(payload.order_number).toBe("BXJ-1001");
    expect(payload.qikink_shipping).toBe(1);
    expect(payload.gateway).toBe("Prepaid");
    expect(payload.total_order_value).toBe(1299);
    expect(payload.line_items[0].search_from_my_products).toBe(1);
    expect(payload.line_items[0].sku).toBe("QK-TS-M");
    expect(payload.shipping_address.first_name).toBe("John Doe");
    expect(payload.shipping_address.zip).toBe("400001");
    expect(payload.shipping_address.province).toBe("Maharashtra");
    expect(payload.shipping_address.country_code).toBe("IN");
  });
});

describe("Qikink Sandbox Create Order API Calls", () => {
  beforeEach(() => {
    process.env.QIKINK_CLIENT_ID = "927080745992466";
    process.env.QIKINK_CLIENT_SECRET = "test-secret";
    process.env.QIKINK_MODE = "sandbox";
    clearQikinkTokenCache();
    qikinkRateLimiter.reset();
    vi.restoreAllMocks();
  });

  it("submits order successfully to Qikink sandbox endpoint with ClientId and Accesstoken headers", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          ClientId: "927080745992466",
          Accesstoken: "mock-jwt-access-token",
          expires_in: 3600,
        }),
        { status: 200 }
      )
    );

    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          status: "success",
          order_id: "QK-SB-998877",
          message: "Order created successfully",
        }),
        { status: 200 }
      )
    );

    const adapter = new QikinkSandboxAdapter();

    const orderPayload = buildQikinkCreateOrderPayload(
      {
        orderNumber: "BXJ-1002",
        paymentMethod: "COD",
        total: 799,
        shippingAddress: {
          fullName: "Jane Smith",
          address: "45 Park Road",
          city: "Delhi",
          state: "Delhi",
          pinCode: "110001",
          phone: "9123456789",
        },
        email: "jane@example.com",
        phone: "9123456789",
        fullName: "Jane Smith",
      },
      [{ orderItemId: "1", title: "Bold Tee", sku: "SKU1", qikinkSku: "QK-SKU1", quantity: 1, unitPrice: 799 }]
    );

    const order: FulfilmentOrder = {
      id: "ord-1",
      orderNumber: "BXJ-1002",
      items: [{ sku: "QK-SKU1", quantity: 1 }],
      address: {},
      rawQikinkPayload: orderPayload,
    };

    const res = await adapter.submit(order, "key-1");

    expect(res.externalOrderId).toBe("QK-SB-998877");
    expect(res.status).toBe("SUBMITTED");

    expect(fetchSpy).toHaveBeenCalledTimes(2);
    const [createUrl, createOptions] = fetchSpy.mock.calls[1];
    expect(createUrl).toBe("https://sandbox.qikink.com/api/order/create");
    expect((createOptions?.headers as Record<string, string>)["ClientId"]).toBe("927080745992466");
    expect((createOptions?.headers as Record<string, string>)["Accesstoken"]).toBe("mock-jwt-access-token");
    const sentPayload = JSON.parse(String(createOptions?.body)) as QikinkCreateOrderPayload;
    expect(sentPayload.line_items[0].search_from_my_products).toBe(1);
    expect(sentPayload.line_items[0].price).toBe(799);
  });

  it("handles 401 token expiration by refreshing token once and retrying submission", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ Accesstoken: "expired-token", expires_in: 3600 }), { status: 200 })
    );

    fetchSpy.mockResolvedValueOnce(new Response("Token expired", { status: 401 }));

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ Accesstoken: "refreshed-token", expires_in: 3600 }), { status: 200 })
    );

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ order_id: "QK-RETRY-100" }), { status: 200 })
    );

    const adapter = new QikinkSandboxAdapter();
    const orderPayload = buildQikinkCreateOrderPayload(
      {
        orderNumber: "BXJ-1003",
        paymentMethod: "RAZORPAY",
        total: 500,
        shippingAddress: {},
        email: "e@ex.com",
        phone: "9999999999",
        fullName: "Test",
      },
      [{ orderItemId: "1", title: "Tee", sku: "S1", qikinkSku: "QK1", quantity: 1 }]
    );

    const res = await adapter.submit(
      { id: "ord-2", orderNumber: "BXJ-1003", items: [], address: {}, rawQikinkPayload: orderPayload },
      "key-2"
    );

    expect(res.externalOrderId).toBe("QK-RETRY-100");
    expect(fetchSpy).toHaveBeenCalledTimes(4);
  });
});

describe("Qikink Sandbox Single Order Status Sync", () => {
  beforeEach(() => {
    process.env.QIKINK_CLIENT_ID = "927080745992466";
    process.env.QIKINK_CLIENT_SECRET = "test-secret";
    process.env.QIKINK_MODE = "sandbox";
    clearQikinkTokenCache();
    qikinkRateLimiter.reset();
    vi.restoreAllMocks();
  });

  it("maps raw Qikink statuses to YAS FulfilmentStatus accurately", () => {
    expect(mapQikinkStatusToFulfilmentStatus("Order Placed")).toBe("SUBMITTED");
    expect(mapQikinkStatusToFulfilmentStatus("Processing")).toBe("PROCESSING");
    expect(mapQikinkStatusToFulfilmentStatus("In Production")).toBe("IN_PRODUCTION");
    expect(mapQikinkStatusToFulfilmentStatus("Ready to Ship")).toBe("READY_TO_SHIP");
    expect(mapQikinkStatusToFulfilmentStatus("Shipped")).toBe("SHIPPED");
    expect(mapQikinkStatusToFulfilmentStatus("In Transit")).toBe("IN_TRANSIT");
    expect(mapQikinkStatusToFulfilmentStatus("Delivered")).toBe("DELIVERED");
    expect(mapQikinkStatusToFulfilmentStatus("Cancelled")).toBe("CANCELLED");
    expect(mapQikinkStatusToFulfilmentStatus("RTO")).toBe("RTO");
    expect(mapQikinkStatusToFulfilmentStatus("Exception")).toBe("EXCEPTION");

    // Unknown status falls back safely to PROCESSING without erroring
    expect(mapQikinkStatusToFulfilmentStatus("Custom Provider Status")).toBe("PROCESSING");
  });

  it("fetches single order status via GET /api/order?id=<externalOrderId> with ClientId and Accesstoken headers", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    // 1. Token response
    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ Accesstoken: "token-sync-123", expires_in: 3600 }), { status: 200 })
    );

    // 2. Single Order GET response
    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          order_id: "998877",
          status: "In Production",
          shipping: {
            awb: "1234567890",
            tracking_link: "https://courierupdates.com/?awb=1234567890",
          },
        }),
        { status: 200 }
      )
    );

    const adapter = new QikinkSandboxAdapter();
    const data = await adapter.sync("998877");

    expect(data.order_id).toBe("998877");
    expect(data.status).toBe("In Production");
    expect(data.shipping?.awb).toBe("1234567890");
    expect(data.shipping?.tracking_link).toBe("https://courierupdates.com/?awb=1234567890");

    expect(fetchSpy).toHaveBeenCalledTimes(2);
    const [getUrl, getOptions] = fetchSpy.mock.calls[1];
    expect(getUrl).toBe("https://sandbox.qikink.com/api/order?id=998877");
    expect(getOptions?.method).toBe("GET");
    expect((getOptions?.headers as Record<string, string>)["ClientId"]).toBe("927080745992466");
    expect((getOptions?.headers as Record<string, string>)["Accesstoken"]).toBe("token-sync-123");
  });

  it("handles 401 on status sync by forcing token refresh once and retrying", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    // Token
    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ Accesstoken: "expired-tok", expires_in: 3600 }), { status: 200 })
    );

    // GET 401
    fetchSpy.mockResolvedValueOnce(new Response("Unauthorized", { status: 401 }));

    // Refreshed Token
    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ Accesstoken: "fresh-tok", expires_in: 3600 }), { status: 200 })
    );

    // Retry GET 200
    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ order_id: "100", status: "Shipped" }), { status: 200 })
    );

    const adapter = new QikinkSandboxAdapter();
    const data = await adapter.sync("100");

    expect(data.status).toBe("Shipped");
    expect(fetchSpy).toHaveBeenCalledTimes(4);
  });

  it("throws QikinkRateLimitError on HTTP 429 rate limit response", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ Accesstoken: "tok", expires_in: 3600 }), { status: 200 })
    );

    fetchSpy.mockResolvedValueOnce(new Response("Rate limited", { status: 429 }));

    const adapter = new QikinkSandboxAdapter();
    await expect(adapter.sync("100")).rejects.toThrow(QikinkRateLimitError);
  });

  it("throws QikinkUnavailableError on HTTP 500 server error", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ Accesstoken: "tok", expires_in: 3600 }), { status: 200 })
    );

    fetchSpy.mockResolvedValueOnce(new Response("Server Error", { status: 500 }));

    const adapter = new QikinkSandboxAdapter();
    await expect(adapter.sync("100")).rejects.toThrow(QikinkUnavailableError);
  });
});
