import { PRODUCT_IDENTITY } from "../../../../packages/core/src/identity";

export async function loader() {
  return Response.json({
    product: PRODUCT_IDENTITY.product,
    productId: PRODUCT_IDENTITY.productId,
    creator: PRODUCT_IDENTITY.creator,
    creatorDisplay: PRODUCT_IDENTITY.creatorDisplay,
    identityVersion: PRODUCT_IDENTITY.identityVersion,
    protection: "compiled-in-product-identity",
  });
}
