// SPDX-License-Identifier: GPL-3.0-or-later
import {
  choices,
  limits,
  colors,
  moneyKeys,
  validOrder,
} from "./public/options.js";
import { initial, upgrade } from "./content.js";
const json = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
const error = (msg, status = 400) => json({ error: msg }, status);
const validEmail = (s) =>
  typeof s === "string" &&
  s.length < 180 &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
function valid(value, template, key = "") {
  if (Object.hasOwn(choices, key) && !choices[key].includes(value))
    return false;
  if (
    Object.hasOwn(limits, key) &&
    (!Number.isInteger(value) ||
      value < limits[key][0] ||
      value > limits[key][1])
  )
    return false;
  if (colors.includes(key))
    return typeof value === "string" && /^#[a-f0-9]{6}$/i.test(value);
  if (moneyKeys.includes(key) && typeof template === "number")
    return (
      Number.isFinite(value) &&
      value >= (key === "price" ? 0.01 : 0) &&
      value <= 1e7 &&
      Math.abs(Math.round(value * 100) - value * 100) < 1e-5
    );
  if (key === "sectionOrder") return validOrder(value);
  if (Array.isArray(template))
    return (
      Array.isArray(value) &&
      value.length > 0 &&
      value.length <= (key === "products" ? 400 : 40) &&
      value.every((i) => valid(i, template[0]))
    );
  if (typeof template === "object")
    return (
      value &&
      typeof value === "object" &&
      Object.keys(template).length === Object.keys(value).length &&
      Object.keys(template).every((k) => valid(value[k], template[k], k))
    );
  if (typeof template === "boolean") return typeof value === "boolean";
  if (typeof template === "number")
    return (
      Number.isInteger(value) &&
      value >= 0 &&
      value <= 10000000 &&
      (key !== "price" || value > 0) &&
      (key !== "rating" || (value > 0 && value <= 5))
    );
  if (typeof value !== "string" || !value.trim() || value.length > 1800)
    return false;
  if (key === "image" && value === "/logo.svg") return true;
  if (key === "image")
    return /^\/(art\/[a-z0-9]+\.webp|media\/[a-f0-9-]{36})$/.test(value);
  if (key === "id") return /^[a-z0-9-]{1,50}$/.test(value);
  if (key === "email") return validEmail(value);
  return true;
}
const imageTypes = ["image/webp", "image/png", "image/jpeg"];
async function content(db) {
  const row = await db
    .prepare("SELECT version,body FROM content WHERE id=1")
    .first();
  return row
    ? { version: row.version, data: upgrade(JSON.parse(row.body)) }
    : { version: 0, data: initial };
}
export async function handle(request, env, asset) {
  try {
    const { pathname: path, origin } = new URL(request.url),
      method = request.method,
      db = env.DB;
    if (
      method !== "GET" &&
      (request.headers.get("x-boutique") !== "1" ||
        (request.headers.get("origin") &&
          request.headers.get("origin") !== origin))
    )
      return error("Invalid request", 403);
    if (path === "/api/content" && method === "GET")
      return json(await content(db));
    if (method === "POST" && path !== "/api/admin/upload") {
      if (+request.headers.get("content-length") > 30000)
        return error("Request too large");
      const input = await request.json();
      if (!validEmail(input?.email))
        return error("Please enter a valid email address.");
      const email = input.email.toLowerCase(),
        created = new Date().toISOString();
      if (path === "/api/subscribe") {
        await db
          .prepare("INSERT OR IGNORE INTO subscribers VALUES (?,?)")
          .bind(email, created)
          .run();
        return json({ ok: true });
      }
      if (path === "/api/track") {
        const row = await db
          .prepare(
            "SELECT id,created,status,total,items FROM orders WHERE id=? AND email=?",
          )
          .bind(String(input.id).toUpperCase().trim(), email)
          .first();
        return row
          ? json({ ...row, items: JSON.parse(row.items) })
          : error("No matching order. Check the order number and email.", 404);
      }
      if (path === "/api/orders") {
        const {
          name,
          phone,
          city,
          address,
          items,
          gift = false,
          note = "",
          version,
        } = input;
        if (
          ![name, phone, city, address].every(
            (s) => typeof s === "string" && s.trim() && s.length <= 300,
          ) ||
          !/^[+\d() .-]{7,28}$/.test(phone) ||
          phone.replace(/\D/g, "").length < 7 ||
          typeof note !== "string" ||
          note.length > 250
        )
          return error("Check your contact and shipping details.");
        if (!Array.isArray(items) || !items.length || items.length > 80)
          return error("Check your shopping bag.");
        const latest = await content(db);
        if (
          latest.version !== version ||
          input.currency !== latest.data.checkout.currency
        )
          return error(
            "The collection has changed. Refresh and check your shopping bag.",
            409,
          );
        if (!latest.data.checkout.enableOrders)
          return error(latest.data.checkout.closedNote, 409);
        if (gift && !latest.data.checkout.enableGifts)
          return error("Gift wrapping is currently unavailable.", 409);
        const { products, shop } = latest.data,
          lines = [];
        let subtotal = 0;
        for (const line of items) {
          const product = products.find((p) => p.id === line?.id);
          if (
            !product?.available ||
            !Number.isInteger(line.qty) ||
            line.qty < 1 ||
            line.qty > 20 ||
            !product.sizes
              .split(",")
              .map((x) => x.trim())
              .includes(line.size)
          )
            return error(
              "An item or size is unavailable. Please check your bag.",
            );
          lines.push({
            id: product.id,
            title: product.title,
            qty: line.qty,
            size: line.size,
            price: product.price,
            currency: latest.data.checkout.currency,
          });
          subtotal += line.qty * Math.round(product.price * 100);
        }
        const delivery =
            subtotal >= Math.round(shop.shippingThreshold * 100)
              ? 0
              : shop.deliveryFee,
          total = (subtotal + Math.round(delivery * 100)) / 100;
        const id = "LB-" + crypto.randomUUID().slice(0, 8).toUpperCase();
        await db
          .prepare("INSERT INTO orders VALUES (?,?, 'Received',?,?,?,?,?)")
          .bind(
            id,
            created,
            email,
            JSON.stringify({
              name,
              phone,
              city,
              address,
              gift: !!gift,
              note: gift ? note : "",
            }),
            JSON.stringify(lines),
            total,
            delivery,
          )
          .run();
        return json({ id, total }, 201);
      }
    }
    if (path.startsWith("/media/") && method === "GET") {
      const obj = await env.BUCKET.get(path.slice(7));
      return obj
        ? new Response(obj.body, {
            headers: {
              "Content-Type": obj.httpMetadata.contentType,
              "X-Content-Type-Options": "nosniff",
              "Cache-Control": "public,max-age=31536000,immutable",
            },
          })
        : error("Missing image", 404);
    }
    if (path.startsWith("/api/admin")) {
      const user = request.headers.get("oai-authenticated-user-email");
      if (!user || user.toLowerCase() !== env.ADMIN_EMAIL?.toLowerCase())
        return error("Sign in with the store owner account.", 403);
      if (path === "/api/admin/orders" && method === "GET")
        return json(
          (
            await db.prepare("SELECT * FROM orders ORDER BY created DESC").all()
          ).results.map((o) => ({
            ...o,
            items: JSON.parse(o.items),
            customer: JSON.parse(o.customer),
          })),
        );
      if (path === "/api/admin/subscribers" && method === "GET")
        return json(
          (
            await db
              .prepare("SELECT * FROM subscribers ORDER BY created DESC")
              .all()
          ).results,
        );
      if (path === "/api/admin/orders" && method === "PATCH") {
        const { id, status } = await request.json();
        if (
          ![
            "Received",
            "Confirmed",
            "Packed",
            "Shipped",
            "Delivered",
            "Cancelled",
          ].includes(status)
        )
          return error("Invalid status");
        await db
          .prepare("UPDATE orders SET status=? WHERE id=?")
          .bind(status, id)
          .run();
        return json({ ok: true });
      }
      if (path === "/api/admin/content" && method === "PUT") {
        const { version, data } = await request.json();
        if (
          !valid(data, initial) ||
          !Number.isInteger(version) ||
          new Set(data.products.map((p) => p.id)).size !==
            data.products.length ||
          JSON.stringify(data).length > 950000
        )
          return error(
            "Check required fields, prices and image links before saving.",
          );
        const result = await db
          .prepare(
            "INSERT INTO content VALUES (1,1,?) ON CONFLICT(id) DO UPDATE SET version=content.version+1, body=excluded.body WHERE content.version=?",
          )
          .bind(JSON.stringify(data), version)
          .run();
        return result.meta.changes
          ? json({ version: version + 1 })
          : error(
              "A newer version was saved. Reload to see those changes.",
              409,
            );
      }
      if (path === "/api/admin/upload" && method === "POST") {
        const contentType = request.headers.get("content-type"),
          size = +request.headers.get("content-length");
        if (!imageTypes.includes(contentType) || size > 5000000)
          return error("Choose a PNG, JPG or WebP under 5 MB.");
        const bytes = await request.arrayBuffer(),
          id = crypto.randomUUID();
        if (!bytes.byteLength || bytes.byteLength > 5000000)
          return error("Image must be under 5 MB.");
        await env.BUCKET.put(id, bytes, { httpMetadata: { contentType } });
        return json({ url: "/media/" + id });
      }
    }
    if (method === "GET")
      return await asset(
        path === "/"
          ? "/index.html"
          : path === "/admin" || path === "/admin/"
            ? "/admin.html"
            : path,
      );
    return error("Not found", 404);
  } catch (e) {
    return e instanceof SyntaxError || e instanceof TypeError
      ? error("Invalid data")
      : error("Unable to process your request. Please try again.", 500);
  }
}
