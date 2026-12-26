// SPDX-License-Identifier: GPL-3.0-or-later
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import worker from "../dist/server/index.js";
import { database } from "./dev.mjs";
const storage = new Map();
const env = {
  DB: database(":memory:"),
  ADMIN_EMAIL: "owner@example.org",
  BUCKET: {
    put(k, body, { httpMetadata }) {
      storage.set(k, { body, httpMetadata });
    },
    get(k) {
      return storage.get(k);
    },
  },
};
const origin = "https://boutique.example.org";
function client(path, init = {}, owner = true) {
  const headers = new Headers(init.headers);
  if (owner) headers.set("oai-authenticated-user-email", env.ADMIN_EMAIL);
  return worker.fetch(new Request(origin + path, { ...init, headers }), env);
}
import { build } from "esbuild";
function write(method, data) {
  return {
    method,
    body: JSON.stringify(data),
    headers: { "x-boutique": "1", origin, "content-type": "application/json" },
  };
}
const wait = () => new Promise((r) => setTimeout(r, 55));
async function dom(path, name) {
  const html = await (await client(path)).text();
  const { window: w } = new JSDOM(html, {
    url: origin + path,
    runScripts: "outside-only",
  });
  w.HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  w.HTMLDialogElement.prototype.close = function () {
    if (this.open) {
      this.open = false;
      this.onclose?.();
    }
  };
  w.scrollTo = () => {};
  w.HTMLElement.prototype.scrollIntoView = () => {};
  w.document.fonts = { ready: Promise.resolve() };
  w.fetch = (p, i) => client(p, i, path === "/admin");
  const js = await build({
    entryPoints: ["public/" + name + ".js"],
    write: false,
    bundle: true,
    format: "iife",
    external: ["/motion.js"],
  });
  w.eval(js.outputFiles[0].text);
  await wait();
  return { $: (s) => w.document.querySelector(s), w };
}
test("Packaged assets and all catalog photos", async () => {
  for (const path of [
    "/",
    "/admin",
    "/style.css",
    "/admin.css",
    "/admin.js",
    "/store.js",
    "/icons.js",
    "/common.js",
    "/motion.js",
    "/caveat.woff2",
    "/dm-sans.woff2",
    "/lora.woff2",
    "/manrope.woff2",
    "/logo.svg",
  ]) {
    const r = await client(path);
    assert.equal(r.status, 200, path);
    assert.ok((await r.arrayBuffer()).byteLength > 200);
  }
  const { data } = await (await client("/api/content")).json();
  for (const [, path] of JSON.stringify(data).matchAll(/"image":"([^"]+)"/g))
    assert.equal((await client(path)).status, 200);
});
test("Admin authorization and origin checks", async () => {
  for (const path of [
    "/api/admin/orders",
    "/api/admin/content",
    "/api/admin/upload",
    "/api/admin/subscribers",
  ])
    assert.equal((await client(path, {}, false)).status, 403);
  const init = write("POST", {});
  init.headers.origin = "https://different.example.com";
  assert.equal((await client("/api/orders", init)).status, 403);
  assert.equal(
    (await client("/api/orders", write("POST", {}), false)).status,
    400,
  );
});
test("Seven complete categories, unique products and PKR offers", async () => {
  const { data } = await (await client("/api/content")).json();
  const { products, shop, checkout, categories } = data;
  assert.equal(products.length, 35);
  assert.equal(new Set(products.map((p) => p.image)).size, 35);
  assert.equal(products.filter((p) => p.newArrival).length, 21);
  assert.equal(checkout.currency, "PKR");
  assert.equal(shop.shippingThreshold, 14000);
  assert.equal(shop.deliveryFee, 1400);
  for (const c of categories) {
    const group = products.filter((p) => p.group === c.title);
    assert.equal(group.length, 5);
    assert.ok(group.filter((p) => p.newArrival).length >= 2);
  }
  assert.ok(products.every((p) => p.price >= 1000 && p.available));
  assert.equal(products.find((p) => p.id === "n18").model, "Teddy");
  const { w, $ } = await dom("/", "store");
  $(".promo:last-child a").click();
  await wait();
  assert.equal(w.document.querySelectorAll("#catalog del").length, 6);
  assert.equal($("#catalog del").textContent, "PKR 8,400");
  w.close();
});
test("Navigation, search, wishlist, collections and signup", async () => {
  const { $, w } = await dom("/", "store");
  assert.match($("h1").textContent, /Adorable Outfits/);
  assert.match($("#message").textContent, /PKR 14,000/);
  assert.match($(".perks").textContent, /PKR 14,000/);
  assert.equal($("#new .price").textContent, "PKR 7,840");
  assert.equal(w.document.querySelectorAll(".category").length, 7);
  assert.equal(w.document.querySelectorAll("#new .card").length, 5);
  assert.equal(
    $(".category").getAttribute("href"),
    "#shop/Onesies%20%26%20Bodysuits",
  );
  $("#search").click();
  $("#finder input").value = "shoes";
  $("#finder input").oninput();
  $(".searchlist button").click();
  assert.match($("#inner h2").textContent, /Sneakers/);
  $(".savelink").click();
  $(".close").click();
  $("[data-do=wishlist]").click();
  await wait();
  assert.equal($("#catalog .card-name").textContent, "Milk & Honey Sneakers");
  $("nav button[data-do=collections]").click();
  $(".collection-list a").click();
  await wait();
  assert.match($("#catalog h1").textContent, /Newborn/);
  assert.equal(w.document.querySelectorAll("#catalog .card").length, 8);
  $("#fit").value = "Newborn";
  $("#fit").onchange();
  assert.equal(w.document.querySelectorAll("#catalog .card").length, 6);
  $("#sort").selectedIndex = 1;
  $("#sort").onchange();
  assert.equal($("#catalog .price").textContent, "PKR 3,080");
  $("#subscribe input").value = "person@example.com";
  $("#subscribe").requestSubmit();
  await wait();
  assert.match($("#subscribe").textContent, /Thank you/);
  assert.equal(
    (await (await client("/api/admin/subscribers")).json()).length,
    1,
  );
  w.close();
});
const person = {
  name: "Test Customer",
  phone: "03001234567",
  city: "Lahore",
  address: "Test street",
  email: "test@example.org",
};
let order;
test("Choose a size, change quantity, add gift note and place a COD order", async () => {
  const { $, w } = await dom("/", "store");
  $("#new .card-link").click();
  $("#add").click();
  assert.match($(".notice").textContent, /choose/);
  $(".sizes button").click();
  $("#add").click();
  assert.match($(".summary").textContent, /PKR 9,240/);
  $("[data-plus]").click();
  assert.match($(".summary").textContent, /PKR 15,680/);
  assert.match($(".summary").textContent, /Free/);
  $("[data-do=checkout]").click();
  const form = $("#checkout");
  for (const [k, v] of Object.entries(person)) form.elements[k].value = v;
  $("#gift").click();
  $("textarea").value = "Best wishes";
  form.requestSubmit();
  await wait();
  assert.match($("#inner").textContent, /Order received/);
  order = $("#inner h3").textContent;
  assert.match(order, /LB-/);
  assert.equal($("[data-do=bag] b").textContent, "0");
  const r = await (await client("/api/admin/orders")).json();
  assert.equal(r[0].customer.note, "Best wishes");
  w.close();
});
test("Order status changes and private tracking", async () => {
  const { $, w } = await dom("/admin", "admin");
  $("#orders").click();
  await wait();
  assert.match($(".order").textContent, /Cash on delivery · PKR 15,680/);
  $(".order select").value = "Shipped";
  await $(".order select").onchange();
  const read = (email) =>
    client("/api/track", write("POST", { id: order, email }), false);
  assert.equal((await read("another@example.org")).status, 404);
  assert.equal((await (await read(person.email)).json()).status, "Shipped");
  w.close();
});
test("Server calculates total and rejects invalid size and quantity", async () => {
  const item = { id: "p0", size: "Newborn", qty: 1, price: 3 };
  const place = (i) =>
    client(
      "/api/orders",
      write("POST", { ...person, version: 0, currency: "PKR", items: [i] }),
      false,
    );
  assert.equal((await (await place(item)).json()).total, 9240);
  assert.equal((await place({ ...item, size: "37Y" })).status, 400);
  assert.equal((await place({ ...item, qty: -1 })).status, 400);
});
test("Checkout protects stale USD tabs and applies free shipping at exactly PKR 14,000", async () => {
  const items = [
    { id: "p0", qty: 1, size: "Newborn" },
    { id: "n18", qty: 1, size: "One size" },
  ];
  const place = (currency) =>
    client(
      "/api/orders",
      write("POST", { ...person, version: 0, currency, items }),
      false,
    );
  assert.equal((await place("USD")).status, 409);
  assert.equal((await place()).status, 409);
  const res = await place("PKR");
  assert.equal(res.status, 201);
  assert.equal((await res.json()).total, 14000);
});
test("Admin edits product, refresh shows new price, stale saves rejected", async () => {
  const { $, w } = await dom("/admin", "admin");
  $("#products").click();
  $(".product summary").click();
  const field = $("[data-k=price]");
  assert.match(field.parentElement.textContent, /Selling price \(PKR\)/);
  field.value = "7499";
  field.oninput();
  await $("#save").onclick();
  assert.match($("#status").textContent, /saved to the storefront/);
  const site = await dom("/", "store");
  assert.equal(site.$("#new .price").textContent, "PKR 7,499");
  const payload = await (await client("/api/content")).json();
  assert.equal(
    (
      await client(
        "/api/admin/content",
        write("PUT", { ...payload, version: 0 }),
      )
    ).status,
    409,
  );
  assert.equal(
    (
      await client(
        "/api/orders",
        write("POST", {
          ...person,
          version: 0,
          currency: "PKR",
          items: [{ id: "p0", size: "Newborn", qty: 1 }],
        }),
      )
    ).status,
    409,
  );
  site.w.close();
  w.close();
});
test("Image upload and replacement", async () => {
  const bytes = readFileSync("public/art/p0.webp");
  const { url } = await (
    await client("/api/admin/upload", {
      method: "POST",
      headers: { "x-boutique": "1", "Content-Type": "image/webp" },
      body: bytes,
    })
  ).json();
  assert.deepEqual(Buffer.from(await (await client(url)).arrayBuffer()), bytes);
  const payload = await (await client("/api/content")).json();
  payload.data.products[0].image = url;
  assert.equal(
    (await client("/api/admin/content", write("PUT", payload))).status,
    200,
  );
});
test("Gift box opens without WebGL", async () => {
  const { window: w } = new JSDOM('<div id="preview"></div>', {
    runScripts: "outside-only",
  });
  w.matchMedia = () => ({ matches: false });
  w.HTMLCanvasElement.prototype.getContext = () => null;
  const js = await build({
    entryPoints: ["motion.js"],
    write: false,
    bundle: true,
    format: "iife",
    globalName: "gift",
  });
  const m = w.eval(js.outputFiles[0].text + ";gift;");
  const host = w.document.querySelector("#preview");
  const stop = m.present(host);
  assert.ok(host.querySelector(".parcel"));
  host.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Enter" }));
  assert.ok(host.querySelector(".opened"));
  stop();
  w.close();
});

test("Category filters, promotional collections and information links", async () => {
  const { $, w } = await dom("/", "store");
  for (const link of w.document.querySelectorAll(
    ".categories a, .promo a, .more, .buttons a",
  )) {
    link.click();
    await wait();
    assert.ok($("#catalog .card"), link.href);
    if (link.matches(".categories a")) {
      assert.equal(
        w.document.querySelectorAll("#catalog .card").length,
        5,
        link.href,
      );
      assert.ok(
        [...w.document.querySelectorAll("#catalog .price")].every((p) =>
          p.textContent.startsWith("PKR "),
        ),
      );
    }
  }
  for (const b of w.document.querySelectorAll(
    ".perks button, .columns button:not(.footer-wish)",
  )) {
    b.click();
    assert.ok($("#modal").open, b.outerHTML);
    assert.ok($("#dialog-title").textContent);
    $(".close").click();
  }
  w.close();
});
test("Older catalogs keep store edits and receive the new theme and 3D defaults", async () => {
  const { data } = await (await client("/api/content")).json();
  const { shop, categories, products, benefits, reviews, banners } = data;
  const old = {
    shop: { ...shop, name: "Old store name" },
    categories,
    products: products.map(({ model, ...p }) => p),
    benefits: benefits.map(({ title, description }) => ({
      title,
      description,
    })),
    reviews,
    banners,
  };
  const DB = database(":memory:");
  DB.prepare("INSERT INTO content VALUES (1,41,?)")
    .bind(JSON.stringify(old))
    .run();
  const migrated = await (
    await worker.fetch(new Request(origin + "/api/content"), { ...env, DB })
  ).json();
  assert.equal(migrated.version, 41);
  assert.equal(migrated.data.shop.name, "Old store name");
  assert.equal(migrated.data.animation.friend, "Bunny");
  assert.equal(migrated.data.products[0].price, old.products[0].price);
  assert.equal(
    migrated.data.products.find((p) => p.id === "c6").model,
    "Bunny",
  );
  assert.equal(migrated.data.benefits[1].action, "shipping");
});
test("Animation model geometry, swing and user rotation change with time", async () => {
  const { nurseryScene } = await import("../nursery.js");
  const { data } = await (await client("/api/content")).json();
  for (const friend of ["Teddy", "Bunny"]) {
    for (const solo of [false, true]) {
      const view = nurseryScene({ ...data.animation, friend }, solo);
      function coordinates(t) {
        view.pose(t, solo ? 1.2 : 2.7, Math.sin(t), 0.5, t);
        view.scene.updateMatrixWorld(true);
        const list = [];
        view.scene.traverseVisible((o) => {
          if (o.isMesh) list.push(...o.matrixWorld.elements);
        });
        assert.ok(list.length > 600 && list.every(Number.isFinite));
        return list;
      }
      assert.notDeepEqual(coordinates(0.1), coordinates(1.6));
      view.dispose();
    }
  }
});
test("Admin changes 3D settings, section order, colors, and prices, and opens preview without publishing", async () => {
  const { $, w } = await dom("/admin", "admin");
  const change = (k, v) => {
    const el = $('[data-k="' + k + '"]');
    if (el.type === "checkbox") el.checked = v;
    else el.value = v;
    el.oninput();
  };
  $("#theme").click();
  change("primary", "#564aab");
  $("#animation").click();
  change("friend", "Teddy");
  change("speed", 78);
  $("#layout").click();
  change("showReviews", false);
  $('#orderList [data-step="1"]').click();
  $("#navigation").click();
  change("shop", "Browse");
  $("#products").click();
  change("price", 23.45);
  $("#previewDraft").click();
  assert.ok($("#previewWindow").open);
  $("#small").click();
  assert.ok($(".frameArea.phone iframe"));
  $("#leave").click();
  assert.equal(
    (await (await client("/api/content")).json()).data.animation.friend,
    "Bunny",
  );
  await $("#save").onclick();
  assert.match($("#status").textContent, /saved to the storefront/);
  const { data } = await (await client("/api/content")).json();
  assert.equal(data.animation.friend, "Teddy");
  assert.equal(data.animation.speed, 78);
  const store = await dom("/", "store");
  assert.equal(
    store.w.document.documentElement.style.getPropertyValue("--primary"),
    "#564aab",
  );
  assert.ok(store.$("#reviews").hidden);
  assert.equal(store.$("#new .price").textContent, "PKR 23.45");
  assert.equal(store.$("#home").children[1].id, "new");
  assert.equal(store.$("nav a:nth-child(2)").textContent, "Browse");
  store.w.close();
  w.close();
});
test("Reject invalid colors and out-of-range speed, enforce paused orders, retain existing order tracking", async () => {
  const body = await (await client("/api/content")).json();
  const save = () => client("/api/admin/content", write("PUT", body));
  body.data.animation.speed = 5000;
  assert.equal((await save()).status, 400);
  body.data.animation.speed = 100;
  body.data.theme.primary = "red;invalid";
  assert.equal((await save()).status, 400);
  body.data.theme.primary = "#532312";
  body.data.checkout.enableOrders = false;
  body.data.checkout.currency = "USD";
  assert.equal((await save()).status, 200);
  const blocked = await client(
    "/api/orders",
    write("POST", {
      ...person,
      currency: "USD",
      version: body.version + 1,
      items: [{ id: "p0", size: "Newborn", qty: 1 }],
    }),
  );
  assert.equal(blocked.status, 409);
  const tracked = await (
    await client(
      "/api/track",
      write("POST", { id: order, email: person.email }),
    )
  ).json();
  assert.equal(tracked.status, "Shipped");
  assert.equal(tracked.items[0].currency, "PKR");
});
test("Historical USD receipts keep their original amount in tracking and admin", async () => {
  const items = [
    {
      id: "p0",
      title: "Cozy Bear Romper",
      qty: 1,
      size: "Newborn",
      price: 28,
      currency: "USD",
    },
  ];
  env.DB.prepare("INSERT INTO orders VALUES (?,?,'Delivered',?,?,?,?,?)")
    .bind(
      "LB-EA000010",
      "2025-03-05",
      person.email,
      JSON.stringify(person),
      JSON.stringify(items),
      33,
      5,
    )
    .run();
  const { w, $ } = await dom("/", "store");
  $("[data-do=track]").click();
  $("#track [name=id]").value = "LB-EA000010";
  $("#track [name=email]").value = person.email;
  $("#track").requestSubmit();
  await wait();
  assert.ok($("#inner").textContent.includes("$33.00"));
  w.close();
  const admin = await dom("/admin", "admin");
  admin.$("#orders").click();
  await wait();
  assert.ok(admin.$("#list").textContent.includes("Cash on delivery · $33.00"));
  assert.ok(
    admin.$("#list").textContent.includes("Cash on delivery · PKR 14,000"),
  );
  admin.w.close();
});
