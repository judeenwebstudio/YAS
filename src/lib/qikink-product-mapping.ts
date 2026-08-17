export const YAS_RAGLAN_QIKINK_MAPPING = {
  slug: "unisex-oversized-raglan",
  myProductId: "64623108",
  designSku: "p2",
  colour: "Olive Green off white",
  variants: {
    XS: { productSku: "UOsRgHs-OgOw-XS", storeSku: "v-9Ruj1SCGaVZWOMYOMRItubTfrgjZ8HCU" },
    S: { productSku: "UOsRgHs-OgOw-S", storeSku: "v-9Ruj1SCGaVZWOMYOMRItubTfrgjZ8HCf" },
    M: { productSku: "UOsRgHs-OgOw-M", storeSku: "v-9Ruj1SCGaVZWOMYOMRItubTfrgjZ8HCY" },
    L: { productSku: "UOsRgHs-OgOw-L", storeSku: "v-9Ruj1SCGaVZWOMYOMRItubTfrgjZ8HCZ" },
    XL: { productSku: "UOsRgHs-OgOw-XL", storeSku: "v-9Ruj1SCGaVZWOMYOMRItubTfrgjZ8HCa" },
    XXL: { productSku: "UOsRgHs-OgOw-XXL", storeSku: "v-9Ruj1SCGaVZWOMYOMRItubTfrgjZ8HCb" },
  },
} as const;

export type YasRaglanSize = keyof typeof YAS_RAGLAN_QIKINK_MAPPING.variants;
