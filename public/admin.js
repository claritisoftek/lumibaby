// SPDX-License-Identifier: GPL-3.0-or-later
import { choices, limits, colors, moneyKeys, validOrder } from "./options.js";
import { $, all, e, format, api, icon as I } from "./common.js";
const pages = {
  shop: ["Shop settings", "user-round"],
  theme: ["Logo & colors", "pencil"],
  animation: ["3D & motion", "rotate-3d"],
  layout: ["Homepage", "menu"],
  navigation: ["Navigation", "chevrons-up-down"],
  footer: ["Footer & signup", "mail"],
  checkout: ["Checkout", "bag"],
  products: ["Products", "bag"],
  collections: ["Collections", "box"],
  banners: ["Banners & offers", "gift"],
  categories: ["Categories", "package"],

  reviews: ["Reviews", "heart"],
  benefits: ["Benefits", "badge-check"],
  orders: ["Orders", "package"],
  subscribers: ["Subscribers", "mail"],
};
const labels = {
  useWordmark: "Show name and tagline beside logo",
  background: "Page background",
  ink: "Body text",
  heading: "Heading color",
  primary: "Primary buttons",
  accent: "Accent hearts",
  band: "Announcement & newsletter",
  buttonInk: "Button and band text",
  typeface: "Heading font",
  bodyFont: "Body font",
  rounding: "Card corner radius (px)",
  buttonShape: "Button shape",
  showFriend: "Show swinging character",
  friend: "Character",
  ribbon: "Bow and bead color",
  star: "Star color",
  ornaments: "Hanging stars and cloud",
  autoPlay: "Play automatically",
  speed: "Animation speed (%)",
  scale: "Character size (%)",
  interactive: "Enable interactive 3D view",
  tilt: "Tilt cards on hover",
  entrances: "Animate sections on scroll",
  viewLabel: "3D button text",
  friendTitle: "3D viewer heading",
  friendButton: "Viewer shopping button",
  destination: "Viewer collection",
  giftBox: "Gift box color",
  giftRibbon: "Gift ribbon color",
  model: "Product 3D preview",
  showSticker: "Show handwritten message",
  heroPosition: "Hero photo alignment (%)",
  heroAlt: "Hero image description",
  secondary: "Secondary button",
  featuredCount: "Maximum featured items",
  sectionOrder: "Homepage section order",
  arrivals: "New arrivals label",
  arrivalsLink: "New arrivals destination",
  shopLink: "Shop destination",
  shopLinks: "Shop links",
  enableOrders: "Accept orders",
  enableGifts: "Offer gift wrapping",
  addLabel: "Add to bag button",
  payLabel: "Order button",
  success: "Confirmation message",
  closedNote: "Ordering paused message",
  action: "Opens",
  icon: "Icon",

  id: "Product code",
  first: "Small heading",
  title: "Title",
  name: "Name",
  announcement: "Announcement bar",
  shippingThreshold: "Free shipping from ",
  deliveryFee: "Shipping fee ",
  email: "Contact email",
  about: "Our story",
  shipping: "Shipping & payment",
  returns: "Return policy",
  sizing: "Size guide",
  button: "Button label",
  dark: "Use light text on a dark photograph",
  original: "Price before discount ",
  price: "Selling price ",
  group: "Category",
  newArrival: "New arrival",
  bestSeller: "Featured favorite",
  available: "Available for purchase",
  sample: "Show sample review label",
  rating: "Rating out of 5",
  items: "Product codes in this look",
  collection: "Collection to open",
  sizes: "Sizes",
  collections: "Collections",
};
const hints = {
  sectionOrder: "Reorder the five sections below. The hero stays first.",
  currency:
    "Values are displayed in this currency without conversion. Update your prices and fees when switching currency.",
  shopLinks: "Separate categories and collection names with commas.",
  destination: "Use All, Sale, a category or collection name.",
  paymentNote:
    "Cash on delivery only. This text is shown above the address fields.",
  model:
    "Optional interactive illustration. Choose Photo only for an item without a suitable model.",

  original: "Use 0 for a full-price product.",
  group: "Match the category name shown under Categories.",
  collections:
    "Separate collection names with commas. Use Newborn, Sunny Days, Cozy Layers, Everyday Basics or Gifts.",
  collection: "Use All, Sale, a category or a collection.",
  sizes: "Separate sizes with commas or enter One size.",
  items: "Separate codes with commas. Find codes in Products.",
  id: "Identifies this item in saved shopping bags.",
};
const instructions = {
  animation:
    "Adjust the nursery scene, card movement and gift box. Preview the result on desktop or phone before saving.",
  theme:
    "Upload your logo and set the colors, fonts and corners used by the store.",
  layout:
    "Choose which sections appear and in what order. Edit the hero text and photos in Banners & offers.",
  footer: "Customize the newsletter, footer links and service labels.",
  collections:
    "Add collections to the Explore Collection menu. Use the same collection name in your product records.",
  checkout:
    "Orders are paid on delivery. Review prices, shipping and offers before changing the store currency.",

  products:
    "Open a piece to edit sizes, stock, pricing and collections. The first five pieces marked as featured favorites appear on the homepage.",
  banners:
    "The first banner is the homepage hero. All additional banners are offers. Choose wide photos with the subject on the right.",
  reviews:
    "Starter reviews are examples. Replace them with customer feedback you have permission to use, then clear the sample label.",
  categories: "Use the same category name on the products assigned to it.",

  benefits:
    "Choose an icon and destination. Enter {threshold} in a description to show the current free shipping minimum.",
};
const statuses = [
  "Received",
  "Confirmed",
  "Packed",
  "Shipped",
  "Delivered",
  "Cancelled",
];
let data,
  version,
  orders,
  current = "shop",
  dirty = false,
  pending = 0;
const save = $("#save"),
  editor = $("#editor");
function msg(s, bad = false) {
  $("#status").textContent = s;
  $("#status").className = bad ? "error" : "";
}
function update() {
  save.disabled = !!pending || !dirty;
}
function change() {
  dirty = true;
  msg("You have unsaved changes.");
  update();
}
window.onbeforeunload = (ev) => {
  if (dirty) {
    ev.preventDefault();
    ev.returnValue = true;
  }
};
const option = (s, v) =>
  "<option " + (s === v ? "selected" : "") + ">" + e(s) + "</option>";
function field(k, v) {
  const name =
      (moneyKeys.includes(k)
        ? labels[k].trim() + " (" + e(data.checkout.currency) + ")"
        : labels[k]) ||
      (k[0].toUpperCase() + k.slice(1)).replace(/[A-Z]/g, " $&").trim(),
    hint = hints[k] ? "<small>" + hints[k] + "</small>" : "";
  if (k === "sectionOrder")
    return (
      '<div class="full"><b>' +
      name +
      "</b>" +
      hint +
      '<div id="orderList"></div></div>'
    );
  if (choices[k])
    return (
      "<label>" +
      name +
      '<select data-k="' +
      k +
      '">' +
      choices[k].map((s) => option(s, v)).join("") +
      "</select>" +
      hint +
      "</label>"
    );
  if (colors.includes(k))
    return (
      "<label>" +
      name +
      '<div class="tint"><input data-k="' +
      k +
      '" type="color" value="' +
      e(v) +
      '"><output>' +
      e(v) +
      "</output></div></label>"
    );
  if (limits[k] && k !== "rating")
    return (
      "<label>" +
      name +
      '<div class="slider"><input data-k="' +
      k +
      '" type="range" min="' +
      limits[k][0] +
      '" max="' +
      limits[k][1] +
      '" value="' +
      v +
      '"><output>' +
      v +
      "</output></div></label>"
    );
  if (k === "image")
    return (
      '<div class="full image"><img src="' +
      e(v) +
      '" alt=""><label>Upload image<input type="file" accept="image/png,image/jpeg,image/webp"><small>JPG, PNG or WebP up to 5 MB</small></label></div>'
    );
  if (typeof v === "boolean")
    return (
      '<label class="check"><input type="checkbox" data-k="' +
      k +
      '" ' +
      (v ? "checked" : "") +
      ">" +
      name +
      "</label>"
    );
  const big =
    (k === "title" && current === "banners") ||
    [
      "sticker",
      "signature",
      "newsletterText",
      "heroAlt",
      "care",
      "planet",
      "about",
      "returns",
      "shipping",
      "sizing",
      "description",
      "quote",
    ].includes(k);
  const type =
    typeof v === "number" ? "number" : k === "email" ? "email" : "text";
  const item = big
    ? '<textarea data-k="' + k + '" maxlength="1800">' + e(v) + "</textarea>"
    : '<input type="' +
      type +
      '" data-k="' +
      k +
      '" value="' +
      e(v) +
      '" ' +
      (k === "id" ? "readonly" : "") +
      ' min="' +
      (k === "price" ? 0.01 : k === "rating" ? 1 : 0) +
      '" max="' +
      (k === "rating" ? 5 : 10000000) +
      '" step="' +
      (moneyKeys.includes(k) ? "0.01" : "1") +
      '" maxlength="220">';
  return (
    '<label class="' +
    (big ? "full" : "") +
    '">' +
    name +
    item +
    hint +
    "</label>"
  );
}
function makeFields(el, row) {
  el.innerHTML =
    '<div class="fields">' +
    Object.entries(row)
      .sort(([k], [l]) => (l === "image") - (k === "image"))
      .map(([k, v]) => field(k, v))
      .join("") +
    "</div>";
  el.querySelectorAll("[data-k]").forEach(
    (input) =>
      (input.oninput = () => {
        const k = input.dataset.k;
        row[k] =
          input.type === "checkbox"
            ? input.checked
            : ["number", "range"].includes(input.type)
              ? input.valueAsNumber
              : input.value;
        if (input.nextElementSibling?.tagName === "OUTPUT")
          input.nextElementSibling.textContent = input.value;
        if (["name", "title"].includes(k) && el.querySelector("summary strong"))
          el.querySelector("summary strong").textContent = input.value;
        change();
      }),
  );
  const order = el.querySelector("#orderList");
  if (order) {
    const names = row.sectionOrder.split(",").map((x) => x.trim());
    function render() {
      order.innerHTML = names
        .map(
          (n, i) =>
            "<div>" +
            e(n) +
            '<button aria-label="Move ' +
            e(n) +
            ' up" ' +
            (i === 0 ? "disabled" : "") +
            ' data-step="-1">↑</button><button aria-label="Move ' +
            e(n) +
            ' down" ' +
            (i === names.length - 1 ? "disabled" : "") +
            ' data-step="1">↓</button></div>',
        )
        .join("");
      [...order.children].forEach((d, i) =>
        d.querySelectorAll("button").forEach(
          (b) =>
            (b.onclick = () => {
              const j = i + Number(b.dataset.step);
              [names[i], names[j]] = [names[j], names[i]];
              row.sectionOrder = names.join(", ");
              render();
              change();
            }),
        ),
      );
    }
    render();
  }
  const file = el.querySelector("[type=file]");
  if (file)
    file.onchange = async () => {
      const f = file.files[0];
      if (!f) return;
      if (f.size > 5000000) {
        msg("Choose a file up to 5 MB.", true);
        return;
      }
      pending++;
      update();
      file.disabled = true;
      msg("Uploading image…");
      try {
        row.image = (await api("admin/upload", "POST", f)).url;
        el.querySelectorAll("img").forEach((im) => (im.src = row.image));
        change();
      } catch (err) {
        msg(err.message, true);
      } finally {
        pending--;
        file.disabled = false;
        update();
      }
    };
}
function draw(key, opened = -1) {
  current = key;
  $("#save").hidden = ["orders", "subscribers"].includes(key);
  document.querySelector("h1").textContent = pages[key][0];
  all("#pages button").forEach((b) =>
    b.classList.toggle("active", b.id === key),
  );
  msg(dirty ? "You have unsaved changes." : "");
  editor.innerHTML = instructions[key]
    ? '<p class="hint">' + instructions[key] + "</p>"
    : "";
  if (key === "orders" || key === "subscribers") {
    inbox(key);
    return;
  }
  if (!Array.isArray(data[key])) {
    const el = document.createElement("div");
    el.className = "panel";
    makeFields(el, data[key]);
    editor.append(el);
    return;
  }
  const rows = data[key],
    allow = true;
  if (allow) {
    const bar = document.createElement("div");
    bar.className = "tools-row";
    bar.innerHTML =
      '<input aria-label="Search records" placeholder="Search ' +
      pages[key][0].toLowerCase() +
      '"><button class="btn" id="add">Add ' +
      {
        collections: "collection",
        benefits: "benefit",
        banners: "banner",
        products: "product",
        reviews: "review",

        categories: "category",
      }[key] +
      "</button>";
    editor.append(bar);
    bar.querySelector("input").oninput = (ev) =>
      all(".product").forEach(
        (el, i) =>
          (el.hidden = !JSON.stringify(rows[i])
            .toLowerCase()
            .includes(ev.target.value.toLowerCase().trim())),
      );
    $("#add").onclick = () => {
      const blank = {
        collections: {
          title: "New collection",
          image: "/art/p3.webp",
          collection: "All",
        },
        banners: {
          title: "New offer",
          image: "/art/offer.webp",
          first: "Offer",
          description: "",
          button: "Shop Now",
          collection: "All",
        },
        benefits: {
          title: "New benefit",
          description: "",
          action: "help",
          icon: "heart",
        },
        products: {
          ...rows[0],
          model: "Photo only",
          id: "p" + crypto.randomUUID().slice(0, 8),
          title: "New product",
          price: 1,
          original: 0,
          description: "",
          available: false,
          bestSeller: false,
          newArrival: false,
        },
        reviews: { name: "", quote: "", sample: false, rating: 5 },
        categories: { title: "New category", image: "/art/c0.webp" },
      };
      if (key === "banners") {
        rows.push(blank[key]);
        draw(key, rows.length - 1);
        editor.lastElementChild.scrollIntoView();
      } else {
        rows.unshift(blank[key]);
        draw(key, 0);
      }
      change();
    };
  }
  rows.forEach((row, i) => {
    const el = document.createElement("details");
    el.className = "product panel";
    makeFields(el, row);
    const sum = document.createElement("summary");
    sum.innerHTML =
      (row.image ? '<img src="' + e(row.image) + '" alt="">' : "") +
      "<span><strong>" +
      e(row.title || row.name || "New review") +
      "</strong><small>" +
      (key === "products"
        ? e(row.id) +
          " · " +
          format(row.price, data.checkout.currency) +
          (row.available ? "" : " · Sold out")
        : key === "banners"
          ? i === 0
            ? "Main campaign"
            : "Promotion " + i
          : "") +
      "</small></span>" +
      I("chevron-down");
    el.prepend(sum);
    el.open = i === opened;
    if (allow) {
      const tools = document.createElement("div");
      tools.className = "record-actions";
      for (const [label, delta] of [
        ["Move up", -1],
        ["Move down", 1],
      ]) {
        if (!rows[i + delta]) continue;
        const move = document.createElement("button");
        move.textContent = label;
        move.onclick = () => {
          [rows[i], rows[i + delta]] = [rows[i + delta], rows[i]];
          draw(key, i + delta);
          change();
          all(".product")[i + delta].scrollIntoView({ block: "center" });
        };
        tools.append(move);
      }
      if (i > 1) {
        const up = document.createElement("button");
        up.textContent = "Move to first";
        up.onclick = () => {
          rows.splice(i, 1);
          rows.unshift(row);
          draw(key, 0);
          change();
          window.scrollTo(0, 0);
        };
        tools.append(up);
      }
      if (rows.length > 1) {
        const remove = document.createElement("button");
        remove.className = "remove";
        remove.textContent = "Remove";
        remove.onclick = () => {
          if (
            confirm("Remove this entry? The change goes live when you save.")
          ) {
            rows.splice(i, 1);
            draw(key);
            change();
          }
        };
        tools.append(remove);
      }
      el.append(tools);
    }
    editor.append(el);
  });
}
function count() {
  $("#orders b").textContent = orders.filter(
    (o) => o.status === "Received",
  ).length;
}
async function inbox(key) {
  try {
    const rows = await api("admin/" + key);
    if (current !== key) return;
    if (key === "subscribers") {
      editor.innerHTML =
        '<div class="panel"><h3>' +
        rows.length +
        " subscribers</h3>" +
        rows
          .map(
            (r) =>
              '<div class="line"><span>' +
              e(r.email) +
              "</span><small>" +
              new Date(r.created).toLocaleDateString() +
              "</small></div>",
          )
          .join("") +
        "</div>";
      return;
    }
    orders = rows;
    count();
    editor.innerHTML =
      '<div class="tools-row"><input aria-label="Search orders" placeholder="Order number or customer"><select aria-label="Filter status"><option>All orders</option>' +
      statuses.map((s) => option(s)).join("") +
      '</select></div><div id="list"></div>';
    const filter = $(".tools-row select"),
      query = $(".tools-row input");
    function list() {
      const visible = orders.filter(
        (o) =>
          (filter.selectedIndex === 0 || o.status === filter.value) &&
          JSON.stringify(o)
            .toLowerCase()
            .includes(query.value.trim().toLowerCase()),
      );
      $("#list").innerHTML =
        visible
          .map((o) => {
            const c = o.customer,
              amount = (n) => format(n, o.items[0]?.currency || "USD");
            return `<article class="panel order"><div class="between"><h3>${e(o.id)}</h3><select aria-label="Order status">${statuses.map((s) => option(s, o.status)).join("")}</select></div><small>${new Date(o.created).toLocaleString()}</small><p><b>${e(c.name)}</b><br>${e(o.email)} · ${e(c.phone)}<br>${e(c.address)}, ${e(c.city)}</p>${c.gift ? "<p>Gift packaging · " + e(c.note) + "</p>" : ""}<div class="summary">${o.items.map((i) => "<div>" + i.qty + " × " + e(i.title) + " · " + e(i.size) + " · " + amount(i.price * i.qty) + "</div>").join("")}</div><div>Shipping · ${amount(o.delivery)}</div><b>Cash on delivery · ${amount(o.total)}</b></article>`;
          })
          .join("") || '<div class="panel">No matching orders.</div>';
      all(".order select").forEach(
        (s, i) =>
          (s.onchange = async () => {
            const o = visible[i];
            s.disabled = true;
            try {
              await api("admin/orders", "PATCH", { id: o.id, status: s.value });
              o.status = s.value;
              count();
              if (current === "orders") {
                list();
                msg(
                  "Order updated. The customer can see the new status in Track Order.",
                );
              }
            } catch (err) {
              msg(err.message, true);
              s.value = o.status;
              s.disabled = false;
            }
          }),
      );
    }
    list();
    filter.onchange = query.oninput = list;
  } catch (err) {
    msg(err.message, true);
  }
}
function validate() {
  if (!validOrder(data.layout.sectionOrder)) return false;

  for (const [key, value] of Object.entries(data)) {
    const rows = Array.isArray(value) ? value : [value];
    for (const [i, row] of rows.entries())
      for (const [k, v] of Object.entries(row)) {
        if (
          (typeof v === "string" && !v.trim()) ||
          (typeof v === "number" &&
            ((!moneyKeys.includes(k) && !Number.isInteger(v)) ||
              !Number.isFinite(v) ||
              (moneyKeys.includes(k) &&
                Math.abs(v * 100 - Math.round(v * 100)) > 1e-5) ||
              v < 0 ||
              v > 10000000 ||
              (k === "price" && !v) ||
              (k === "rating" && (v < 1 || v > 5)))) ||
          (k === "email" && !/^\S+@\S+\.\S+$/.test(v))
        ) {
          draw(key, i);
          msg("Check the " + (labels[k] || k) + " field.", true);
          const input = all('[data-k="' + k + '"]')[i];
          input?.focus();
          return;
        }
      }
  }
  return true;
}
save.onclick = async () => {
  if (!validate()) return;
  const snapshot = JSON.stringify(data);
  pending++;
  update();
  msg("Saving changes…");
  try {
    const r = await api("admin/content", "PUT", { data, version });
    version = r.version;
    dirty = JSON.stringify(data) !== snapshot;
    if (!dirty && !["orders", "subscribers"].includes(current)) draw(current);
    msg(
      dirty
        ? "New edits still need saving."
        : "Changes saved to the storefront.",
    );
  } catch (err) {
    msg(err.message, true);
  } finally {
    pending--;
    update();
  }
};
async function init() {
  try {
    orders = await api("admin/orders");
    ({ data, version } = await api("content"));
    $("#pages").innerHTML = Object.entries(pages)
      .map(
        ([key, [label, ic]]) =>
          (key === "shop"
            ? "<p>Storefront</p>"
            : key === "products"
              ? "<p>Catalog</p>"
              : key === "orders"
                ? "<p>Customers</p>"
                : "") +
          '<button id="' +
          key +
          '">' +
          I(ic) +
          label +
          (key === "orders" ? "<b></b>" : "") +
          "</button>",
      )
      .join("");
    all("#pages button").forEach(
      (b) =>
        (b.onclick = () => {
          draw(b.id);
          window.scrollTo(0, 0);
        }),
    );
    count();
    draw("shop");
    setupPreview();
  } catch (err) {
    $(".layout").style.display = "block";
    $("aside").hidden = true;
    $("h1").textContent = "Owner access required";
    save.hidden = true;
    msg(err.message, true);
    editor.innerHTML =
      '<a class="link" target="_top" href="/signin-with-chatgpt?return_to=/admin">Sign in with ChatGPT</a>';
  }
}
init();

function setupPreview() {
  const preview = $("#previewWindow"),
    button = $("#previewDraft");
  const area = $(".frameArea");
  let frame;
  button.disabled = false;
  button.onclick = () => {
    if (!validate()) return;
    frame = document.createElement("iframe");
    frame.title = "LumiBaby preview";
    frame.src = "/?draft=1";
    area.replaceChildren(frame);
    preview.showModal();
  };
  window.addEventListener("message", (ev) => {
    if (
      frame &&
      ev.source === frame.contentWindow &&
      ev.origin === location.origin &&
      ev.data?.type === "lumibaby-ready"
    )
      frame.contentWindow.postMessage(
        { type: "lumibaby-preview", data },
        location.origin,
      );
  });
  for (const id of ["large", "small"])
    $("#" + id).onclick = () => {
      area.classList.toggle("phone", id === "small");
      $("#large").setAttribute("aria-pressed", id === "large");
      $("#small").setAttribute("aria-pressed", id === "small");
    };
  $("#leave").onclick = () => preview.close();
  preview.onclose = () => {
    area.replaceChildren();
    frame = null;
  };
}
