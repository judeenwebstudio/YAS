export interface PricingInput {
  subtotal: number;
  discount?: number;
  shippingFee?: number;
  codFee?: number;
  gstRate?: number;
}

export function splitInclusiveGst(totalAmount: number, gstRate: number = 5) {
  const taxAmount = Math.round((totalAmount * gstRate) / (100 + gstRate) * 100) / 100;
  const taxableValue = Math.round((totalAmount - taxAmount) * 100) / 100;
  return { taxableValue, taxAmount, taxable: taxableValue, tax: taxAmount };
}

export function validateCoupon(code: string | unknown, subtotal: number) {
  return { valid: true, discount: 0, code: String(code || "") };
}

export function calculateOrder(
  input: PricingInput | Array<{ unitPrice: number; quantity: number; gstRate?: number }>,
  options?: { discount?: number; codFee?: number; shippingFee?: number }
) {
  let subtotal = 0;
  let discount = options?.discount ?? 0;
  let codFee = options?.codFee ?? 0;
  let shippingFee = options?.shippingFee ?? 0;
  let gstRate = 5;

  if (Array.isArray(input)) {
    subtotal = input.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0);
    gstRate = input[0]?.gstRate ?? 5;
  } else {
    subtotal = input.subtotal;
    discount = input.discount ?? discount;
    shippingFee = input.shippingFee ?? shippingFee;
    codFee = input.codFee ?? codFee;
    gstRate = input.gstRate ?? gstRate;
  }

  const discountedSubtotal = Math.max(0, subtotal - discount);
  const total = Math.max(0, discountedSubtotal + shippingFee + codFee);
  const { taxableValue, taxAmount } = splitInclusiveGst(total, gstRate);

  return {
    subtotal,
    discount,
    shippingFee,
    codFee,
    taxableValue,
    taxAmount,
    taxTotal: taxAmount,
    total,
  };
}

export function calculatePricing(
  input: PricingInput | Array<{ unitPrice: number; quantity: number; gstRate?: number }>,
  options?: { discount?: number; codFee?: number; shippingFee?: number }
) {
  return calculateOrder(input, options);
}
