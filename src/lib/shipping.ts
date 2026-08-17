const INDIA_PIN_PATTERN = /^\d{6}$/;

export const TEMPORARY_SHIPPING_RULE =
  "Temporary YAS rule: free shipping from ₹999; otherwise ₹79. A valid PIN format is checked, but Qikink serviceability is not claimed.";

export function calculateShipping(input: { subtotal: number; pinCode: string }) {
  if (!INDIA_PIN_PATTERN.test(input.pinCode)) {
    throw new Error("Enter a valid 6-digit Indian PIN code");
  }

  return {
    shippingFee: input.subtotal >= 999 ? 0 : 79,
    serviceabilityVerified: false,
    notice: TEMPORARY_SHIPPING_RULE,
  };
}
