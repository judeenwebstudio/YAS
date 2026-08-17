"use client";

import Image from "next/image";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Product = { productId: string; variantId: string; productName: string; image: string; sku: string; size: string; colour: string; stock: number; unitPrice: number; gstRate: number };
type Address = { id: string; fullName: string; mobile: string; addressLine1: string; addressLine2: string; city: string; state: string; pinCode: string };
type Quote = Product & { quantity: number; subtotal: number; discount: number; shippingFee: number; codFee: number; taxTotal: number; total: number; shippingNotice: string; couponCode?: string|null; couponMessage?: string|null };
const money = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);

export function DirectCheckoutForm({ product, quantity, customer, addresses }: { product: Product; quantity: number; customer: { name: string; email: string; phone: string } | null; addresses: Address[] }) {
  const router = useRouter();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [pinCode, setPinCode] = useState("");
  useEffect(() => { setIdempotencyKey(crypto.randomUUID()); }, []);

  const refreshQuote = async (pinCodeValue: string, coupon = couponCode) => {
    if (!/^\d{6}$/.test(pinCodeValue)) { setQuote(null); return; }
    const response = await fetch("/api/checkout/quote", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ productId: product.productId, variantId: product.variantId, quantity, pinCode: pinCodeValue, couponCode: coupon || undefined }) });
    const data = await response.json();
    if (!response.ok) { setError(data.error ?? "Unable to calculate shipping"); setQuote(null); return; }
    setError(""); setQuote(data);
  };

  const useAddress = (id: string) => {
    const address = addresses.find((item) => item.id === id);
    const form = document.querySelector<HTMLFormElement>("#direct-checkout-form");
    if (!address || !form) return;
    for (const [name, value] of Object.entries({ fullName: address.fullName, phone: address.mobile, addressLine1: address.addressLine1, addressLine2: address.addressLine2, city: address.city, state: address.state, pinCode: address.pinCode })) {
      const field = form.elements.namedItem(name) as HTMLInputElement | null;
      if (field) field.value = value;
    }
    setPinCode(address.pinCode); void refreshQuote(address.pinCode);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setSubmitting(true); setError("");
    const key = idempotencyKey || crypto.randomUUID();
    setIdempotencyKey(key);
    const payload = Object.fromEntries(new FormData(event.currentTarget));
    const response = await fetch("/api/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...payload, productId: product.productId, variantId: product.variantId, quantity, idempotencyKey: key, paymentMethod: "COD" }) });
    const data = await response.json();
    if (!response.ok) { setError(data.error ?? "Order could not be placed"); setSubmitting(false); return; }
    router.push(`/order-confirmation/${encodeURIComponent(data.orderNumber)}?token=${encodeURIComponent(data.confirmationToken)}`);
  };

  return <div className="direct-checkout-grid">
    <form id="direct-checkout-form" className="form direct-checkout-form" onSubmit={submit}>
      {addresses.length > 0 && <label>Saved address<select defaultValue="" onChange={(event) => useAddress(event.target.value)}><option value="">Enter a new address</option>{addresses.map((address) => <option key={address.id} value={address.id}>{address.fullName} — {address.city}, {address.pinCode}</option>)}</select></label>}
      <h2>Shipping address</h2>
      <div className="checkout-form-row"><label>Full name<input name="fullName" defaultValue={customer?.name ?? ""} autoComplete="name" required /></label><label>Mobile number<input name="phone" defaultValue={customer?.phone ?? ""} pattern="[6-9][0-9]{9}" inputMode="numeric" autoComplete="tel" required /></label></div>
      <label>Email<input name="email" type="email" defaultValue={customer?.email ?? ""} autoComplete="email" required /></label>
      <label>Address line 1<input name="addressLine1" autoComplete="address-line1" required /></label>
      <label>Address line 2<input name="addressLine2" autoComplete="address-line2" /></label>
      <div className="checkout-form-row"><label>City<input name="city" autoComplete="address-level2" required /></label><label>State<input name="state" autoComplete="address-level1" required /></label></div>
      <label>PIN code<input name="pinCode" pattern="[0-9]{6}" inputMode="numeric" autoComplete="postal-code" onChange={(event) => setPinCode(event.target.value)} onBlur={(event) => void refreshQuote(event.target.value)} required /></label>
      <div className="checkout-coupon"><label>Coupon code<input name="couponCode" value={couponCode} onChange={(event) => setCouponCode(event.target.value.toUpperCase())} maxLength={30} /></label><button className="button outline" type="button" onClick={() => void refreshQuote(pinCode, couponCode)}>Apply</button>{quote?.couponCode ? <button className="coupon-remove" type="button" onClick={() => { setCouponCode(""); void refreshQuote(pinCode, ""); }}>Remove</button> : null}</div>
      {quote?.couponMessage ? <p className="coupon-success" role="status">{quote.couponMessage}</p> : null}
      <label>Order notes (optional)<textarea name="notes" rows={3} /></label>
      <h2>Payment method</h2>
      <label className="cod-option"><input type="radio" checked readOnly /><span><b>Cash on Delivery</b><small>Pay when your order arrives. Includes a ₹49 COD handling fee.</small></span></label>
      {error && <p className="checkout-error" role="alert">{error}</p>}
      <button className="button dark wide" disabled={submitting || !quote}>{submitting ? "Placing order…" : "Place COD order"}</button>
    </form>
    <aside className="direct-order-summary"><h2>Order summary</h2><div className="checkout-product"><Image src={product.image} alt={product.productName} width={112} height={112} unoptimized /><div><strong>{product.productName}</strong><span>Size: {product.size}</span><span>Colour: {product.colour}</span><span>Quantity: {quantity}</span><small>SKU: {product.sku}</small></div></div>
      <dl><div><dt>Unit price</dt><dd>{money(product.unitPrice)}</dd></div><div><dt>Subtotal</dt><dd>{money(product.unitPrice * quantity)}</dd></div>{quote && quote.discount > 0 ? <div><dt>Coupon discount</dt><dd>-{money(quote.discount)}</dd></div> : null}<div><dt>Shipping</dt><dd>{quote ? money(quote.shippingFee) : "Enter PIN"}</dd></div><div><dt>COD fee</dt><dd>{quote ? money(quote.codFee) : "—"}</dd></div><div><dt>GST</dt><dd>{quote ? `${money(quote.taxTotal)} included` : `${product.gstRate}% included`}</dd></div><div className="checkout-total"><dt>Total</dt><dd>{quote ? money(quote.total) : money(product.unitPrice * quantity)}</dd></div></dl>
      <p className="shipping-note">Shipping uses a temporary YAS rate rule. A valid PIN format is checked, but Qikink serviceability is not yet claimed.</p>
    </aside>
  </div>;
}
