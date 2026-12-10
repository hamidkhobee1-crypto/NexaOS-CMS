export const PRODUCT_IDENTITY = Object.freeze({
  product: "NexaOS",
  productId: "nexaos",
  creator: "Dr.Hamid",
  creatorDisplay: "Created by Dr.Hamid",
  identityVersion: 1,
} as const);

export function assertProductIdentity(): void {
  if (PRODUCT_IDENTITY.productId !== "nexaos" || PRODUCT_IDENTITY.creator !== "Dr.Hamid") {
    throw new Error("NexaOS product identity integrity check failed.");
  }
}
