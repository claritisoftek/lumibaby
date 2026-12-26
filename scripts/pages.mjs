// SPDX-License-Identifier: GPL-3.0-or-later
// Build a standalone visitor demo. No hosting credentials or database are used.
import {
  readFileSync as read,
  writeFileSync as write,
  mkdirSync,
  readdirSync,
  cpSync,
} from "node:fs";
import { initial } from "../content.js";
import { render } from "./build.mjs";
const out = "dist/pages/";
mkdirSync(out, { recursive: true });
const demoFiles = /^(admin|manager|export)\.(css|js|html)$/;
function relative(text) {
  return text.replace(
    /(["'`(])\/(?=(?:art\/|[\w.-]+\.(?:js|woff2|svg|css)\b))/g,
    "$1./",
  );
}
function replace(text, target, replacement) {
  if (!text.includes(target)) throw Error("Update Pages build for " + target);
  return text.replace(target, replacement);
}
initial.checkout.payLabel = "Simulate order";
initial.checkout.success =
  "Try tracking this sample order. Nothing was submitted.";
initial.footer.subscribe = "Try signup";
initial.footer.thanks = "Signup preview complete. No email was saved.";
await render();
cpSync("dist/motion.js", out + "motion.js");
cpSync("licenses", out + "licenses", { recursive: true });
for (const file of readdirSync("public")) {
  if (demoFiles.test(file)) continue;
  if (!/\.(html|css|js)$/.test(file) || file === "jar.js") {
    cpSync("public/" + file, out + file, { recursive: true });
    continue;
  }
  let text = relative(read("public/" + file, "utf8"));
  if (file === "index.html") {
    text = text.replace(
      "<head>",
      `<head>
<meta http-equiv="Content-Security-Policy" content="connect-src 'self'; form-action 'none'; base-uri 'self'">
<meta name="robots" content="noindex">
<script src="./demo.js"></script>`,
    );
  }
  text = text.replace(
    /href="\/admin">[^<]+<\/a>/g,
    'href="./admin/">Admin preview</a>',
  );
  if (file === "index.html") {
    text = text
      .replace('autocomplete="email"', 'readonly value="demo@example.com"')
      .replace(">Subscribe</button>", ">Try signup</button>");
  }
  if (file === "common.js") {
    text =
      text.slice(0, text.indexOf("export async function api(")) +
      "export const api = window.demoShop;\n";
  }
  if (file === "store.js") {
    text = replace(
      text,
      '<form id="checkout">',
      '<form id="checkout"><p>Demo checkout with sample details. No order will be sent.</p>',
    )
      .replace("Place Order", "Simulate order")
      .replace("Order received", "Demo order complete")
      .replace(
        "Keep this order number to track your delivery.",
        "Try tracking this sample order. Nothing was submitted.",
      )
      .replace(
        "Thank you for joining our mailing list.",
        "Signup preview complete. No email was saved.",
      )
      .replace(
        '<form id="track">',
        '<form id="track"><p>Track a demo order from this tab.</p>',
      )
      .replace(" on delivery.</p>", " on delivery in the full store.</p>");
  }
  write(out + file, text);
}
write(out + ".nojekyll", "");
cpSync("LICENSE", out + "LICENSE");
mkdirSync(out + "admin/", { recursive: true });
cpSync("docs/admin.jpg", out + "admin/preview.jpg");
const title = read("package.json", "utf8");
const name = JSON.parse(title).name;
write(
  out + "admin/index.html",
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Admin preview · ${name}</title><style>body{background:#f7f7f7;color:#202636;margin:0;font:16px/1.5 system-ui}main{max-width:1320px;margin:auto;padding:24px}header{display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap}h1{font-size:26px;margin:0}a{color:inherit}img{width:100%;border:1px solid #0001;border-radius:15px;box-shadow:0 6px 28px #17234515}</style></head><body><main><header><h1>Admin preview</h1><a href="../">← Back to the demo</a></header><p>This screenshot shows the manager with sample content. Editing is available in the full application.</p><img src="preview.jpg" alt="Manager interface with example settings"></main></body></html>`,
);
function demoShop() {
  const { products, shop } = window.demoContent.data;
  const key = "preview-" + shop.name;
  const samples = {
    name: "Sample Customer",
    email: "demo@example.com",
    phone: "03000000000",
    city: "Karachi",
    address: "1 Example Street",
  };
  const fill = () => {
    for (const field of document.querySelectorAll(
      "#checkout input[name], #track input[name=email]",
    )) {
      if (!field.readOnly && Object.hasOwn(samples, field.name)) {
        field.value = samples[field.name];
        field.readOnly = true;
      }
    }
  };
  new MutationObserver(fill).observe(document, {
    childList: true,
    subtree: true,
  });
  window.demoShop = async (path, method, body) => {
    if (path === "content") return window.demoContent;
    if (path === "subscribe") return { ok: true };
    if (path === "orders") {
      const items = body.items.map(({ id, size, qty }) => {
        const p = products.find((p) => p.id === id);
        return { title: p.title, price: p.price, size, qty, currency: "PKR" };
      });
      const sub = items.reduce((s, i) => s + i.price * i.qty, 0);
      const total =
        sub + (sub >= shop.shippingThreshold ? 0 : shop.deliveryFee);
      const id = "DEMO-" + Date.now().toString(36).toUpperCase();
      const record = {
        id,
        items,
        total,
        status: "Packing · Demo only",
        created: new Date().toISOString(),
      };
      sessionStorage.setItem(key + id, JSON.stringify(record));
      return record;
    }
    if (path === "track") {
      const saved = sessionStorage.getItem(key + body.id.trim().toUpperCase());
      if (saved) return JSON.parse(saved);
      throw Error("Use an order number created in this demo tab.");
    }
    throw Error("This feature needs the full store.");
  };
}
write(
  out + "demo.js",
  "window.demoContent=" +
    relative(JSON.stringify({ version: 1, data: initial })) +
    ";\n(" +
    demoShop.toString() +
    ")()\n",
);
