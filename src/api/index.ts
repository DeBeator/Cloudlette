export { API_MODE } from "./config";

import * as realProducts from "./products";
import * as realAuth from "./auth";
import * as realCart from "./cart";
import * as realOrders from "./orders";
import * as realWishlist from "./wishlist";
import * as realCheckout from "./checkout";
import * as realContact from "./contact";

export const products = realProducts;
export const auth = realAuth;
export const cart = realCart;
export const orders = realOrders;
export const wishlist = realWishlist;
export const checkout = realCheckout;
export const contact = realContact;
