import { GstoreAddedToCartPopup } from "./GstoreAddedToCartPopup";
import { GstoreSizeSelectModal } from "./GstoreSizeSelectModal";

import "./gstore-add-to-cart.css";

/** Size modal + cart confirmation popup — mounted once in the Gstore layout. */
export function GstoreAddToCartHost() {
  return (
    <>
      <GstoreSizeSelectModal />
      <GstoreAddedToCartPopup />
    </>
  );
}
