// SPDX-License-Identifier: GPL-3.0-or-later
export const choices = {
  friend: ["Bunny", "Teddy"],
  model: ["Photo only", "Bunny", "Teddy", "Gift box"],
  currency: [
    "USD",
    "PKR",
    "EUR",
    "GBP",
    "CAD",
    "AUD",
    "AED",
    "INR",
    "SAR",
    "BDT",
  ],
  typeface: ["Lora", "Manrope", "DM Sans", "Georgia"],
  bodyFont: ["DM Sans", "Manrope", "Lora"],
  buttonShape: ["Pill", "Rounded", "Square"],
  action: [
    "care",
    "planet",
    "shipping",
    "returns",
    "about",
    "size",
    "gift",
    "track",
    "help",
  ],
  icon: [
    "leaf",
    "truck",
    "shield-check",
    "heart",
    "gift",
    "package",
    "hand-heart",
    "badge-check",
    "gem",
    "repeat-2",
    "mail",
  ],
};
export const limits = {
  speed: [20, 180],
  scale: [75, 115],
  rounding: [0, 38],
  heroPosition: [0, 100],
  rating: [1, 5],
  featuredCount: [1, 20],
};
export const colors = [
  "primary",
  "heading",
  "ink",
  "background",
  "accent",
  "buttonInk",
  "band",
  "ribbon",
  "star",
  "giftBox",
  "giftRibbon",
];
export const moneyKeys = [
  "price",
  "original",
  "shippingThreshold",
  "deliveryFee",
];
export const sections = [
  "Categories",
  "Favorites",
  "Offers",
  "Benefits",
  "Reviews",
];
export const orderList = (s) => s.split(",").map((v) => v.trim());
export const validOrder = (s) =>
  typeof s === "string" &&
  orderList(s).length === sections.length &&
  sections.every((x) => orderList(s).includes(x));
export const currencySymbol = (code) =>
  ({ USD: "$", GBP: "£", EUR: "€", INR: "₹", CAD: "C$", AUD: "A$" })[code] ||
  code + " ";
