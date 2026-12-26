// SPDX-License-Identifier: GPL-3.0-or-later
import {
  customize,
  showFriend,
  suspend,
  isDraft,
  readDraft,
} from "./presentation.js";
import { $, all, e, logo, format, parts, api, icon as I } from "./common.js";
const get = (k, d = []) => {
  try {
    return JSON.parse(localStorage.getItem("lumi-" + k)) ?? d;
  } catch {
    return d;
  }
};
const save = (k, v) => {
  if (isDraft) return;
  try {
    localStorage.setItem("lumi-" + k, JSON.stringify(v));
  } catch {}
};
let data,
  version,
  P,
  shop,
  bag = get("bag"),
  wishlist = get("wishlist"),
  gift = false,
  note = "",
  timer,
  cleanup = () => {};
const modal = $("#modal"),
  inner = $("#inner");
const product = (id) => P.find((p) => p.id === id);
const price = (n) => format(n, data.checkout.currency);
const money = (p) =>
  '<span class="price ' +
  (p.original > p.price ? "discount" : "") +
  '">' +
  price(p.price) +
  (p.original > p.price ? "<del>" + price(p.original) + "</del>" : "") +
  "</span>";
const href = (c) => "#shop/" + encodeURIComponent(c);
const link = (c) => '<a href="' + href(c) + '">' + e(c) + "</a>";
const action = (doit, label, cls = "") =>
  '<button class="' + cls + '" data-do="' + doit + '">' + label + "</button>";
const btn = (label, c) =>
  '<a class="btn" href="' +
  href(c) +
  '">' +
  e(label) +
  I("arrow-right") +
  "</a>";
const title = (t) => '<h2 id="dialog-title">' + e(t) + "</h2>";
const click = (n, t) =>
  '<button data-do="' +
  n +
  '" class="line">' +
  e(t) +
  I("chevron-right") +
  "</button>";
const chips = () =>
  data.categories
    .map(
      (o) =>
        '<a class="category" href="' +
        href(o.title) +
        '"><span class="orb"><img src="' +
        e(o.image) +
        '" alt=""></span><span>' +
        e(o.title)
          .replace(" & ", "<br>&amp; ")
          .replace(" &amp; ", "<br>&amp; ") +
        "</span></a>",
    )
    .join("");
function show(content, mode = "drawer") {
  suspend(true);
  cleanup();
  cleanup = () => {};
  modal.className = mode;
  inner.innerHTML =
    mode === "wide" ? content : '<div class="pad">' + content + "</div>";
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function alertText(t) {
  clearTimeout(timer);
  $("#toast").textContent = t;
  timer = setTimeout(() => ($("#toast").textContent = ""), 3200);
}

function header() {
  document.title = shop.name + " | Baby Clothing & Everyday Essentials";
  $("#message").innerHTML =
    I("leaf") +
    " Free Shipping on Orders of " +
    price(shop.shippingThreshold) +
    "+ <span>" +
    e(shop.announcement) +
    "</span>";
  $("#promise").innerHTML = I("heart") + e(shop.promise);
  $(".logo").innerHTML = logo(shop, data.theme);
  for (const [key, sym] of Object.entries({
    account: "user-round",
    menu: "menu",
    close: "x",
  }))
    $("[data-do=" + key + "]").innerHTML = I(sym);
  $("#search").innerHTML =
    I("search") + "<span>Search for outfits, sets, more...</span>";
  counts();
}
function counts() {
  $("[data-do=bag]").innerHTML =
    I("bag") + "<b>" + bag.reduce((n, i) => n + i.qty, 0) + "</b>";
  $("[data-do=wishlist]").innerHTML =
    I("heart") + (wishlist.length ? "<b>" + wishlist.length + "</b>" : "");
  all(".wish").forEach((b) =>
    b.setAttribute("aria-pressed", wishlist.includes(b.dataset.save)),
  );
  save("bag", bag);
  save("wishlist", wishlist);
}
function card(p) {
  const sale = p.original > p.price;
  return `<article class="card"><button data-open="${p.id}" class="card-link"><span class="photo"><img loading="lazy" src="${e(p.image)}" alt="${e(p.title)}">${!p.available || sale ? '<span class="badge">' + (!p.available ? "Sold out" : "−" + Math.round((1 - p.price / p.original) * 100) + "%") + "</span>" : ""}</span><span class="card-name">${e(p.title)}</span>${money(p)}</button><button class="wish" data-save="${p.id}" aria-pressed="${wishlist.includes(p.id)}" aria-label="Save ${e(p.title)}">${I("heart")}</button></article>`;
}
function matches(p, c) {
  if (c === "All") return true;
  if (c === "New Arrivals") return p.newArrival;
  if (c === "Newborn")
    return (
      parts(p.sizes).includes("Newborn") ||
      parts(p.collections).includes("Newborn")
    );
  if (c === "Featured Favorites") return p.bestSeller;
  if (c === "Sale") return p.original > p.price;
  if (c === "Wishlist") return wishlist.includes(p.id);
  if (c.startsWith("Search: ")) return search(c.slice(8)).includes(p);
  return [p.group, ...parts(p.collections)].includes(c);
}
const search = (q) =>
  P.filter((p) =>
    q
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .every((s) =>
        [p.title, p.group, p.collections, p.description]
          .join(" ")
          .toLowerCase()
          .includes(s.replace(/s$/, "")),
      ),
  );

function home() {
  header();
  const hero = data.banners[0];
  $(".campaign").src = hero.image;
  $(".hero-copy").innerHTML =
    '<div class="eyebrow">' +
    e(hero.first) +
    "</div><h1>" +
    e(hero.title).replaceAll("\n", "<br>") +
    '<svg class="doodle" viewBox="0 0 46 42" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 37C7 26 0 6 6 5Q12 3 18 19C29 -1 46 0 38 13Q31 25 19 37Z"/></svg></h1><p>' +
    e(hero.description) +
    '</p><div class="buttons">' +
    btn(hero.button, hero.collection) +
    action("collections", e(data.layout.secondary), "btn outline") +
    "</div>";
  all(".more").forEach(
    (b) => (b.innerHTML = e(data.layout.viewAll) + " " + I("arrow-right")),
  );
  $(".categories").innerHTML = chips();
  $("#new .grid").innerHTML = P.filter((p) => p.bestSeller)
    .slice(0, data.layout.featuredCount)
    .map(card)
    .join("");
  $("#new").hidden = !P.some((p) => p.bestSeller);
  $(".promos").innerHTML = data.banners
    .slice(1)
    .map(
      (b, i) =>
        '<article class="promo"><img src="' +
        e(b.image) +
        '" alt="" loading="lazy"><div><span>' +
        e(b.first) +
        "</span><h2>" +
        e(b.title) +
        "</h2><p>" +
        e(b.description) +
        "</p>" +
        btn(b.button, b.collection) +
        "</div></article>",
    )
    .join("");
  $(".perks").innerHTML = data.benefits
    .map((b, i) =>
      action(
        b.action,
        '<span class="seal-icon">' +
          I(b.icon) +
          "</span><span><b>" +
          e(b.title) +
          "</b><small>" +
          e(
            b.description
              .replace("On orders of $50+", "On orders of {threshold}+")
              .replaceAll("{threshold}", price(shop.shippingThreshold)),
          ) +
          "</small></span>",
      ),
    )
    .join("");
  $(".quotes").innerHTML = data.reviews
    .map(
      (r) =>
        '<article><div class="avatar">' +
        e(r.name.trim().slice(0, 1)) +
        '</div><div><div class="stars" aria-label="' +
        r.rating +
        ' out of five stars">' +
        "★".repeat(r.rating) +
        "</div><p>“" +
        e(r.quote) +
        "”</p><b>" +
        e(r.name) +
        "</b>" +
        (r.sample ? "<small>Sample review</small>" : "") +
        "</div></article>",
    )
    .join("");
  const f = data.footer;
  $(".columns").innerHTML =
    '<div><a class="logo" href="#home">' +
    logo(shop, data.theme) +
    "</a>" +
    action("wishlist", I("heart") + " My Wishlist", "footer-wish") +
    "</div><div><h3>" +
    e(f.shopHeading) +
    "</h3>" +
    parts(f.shopLinks).map(link).join("") +
    "</div><div><h3>" +
    e(f.infoHeading) +
    "</h3>" +
    action("about", e(data.footer.storyTitle)) +
    action("planet", e(data.footer.planetTitle)) +
    action("care", e(data.footer.careTitle)) +
    action("size", e(data.footer.sizeTitle)) +
    "</div><div><h3>" +
    e(f.helpHeading) +
    "</h3>" +
    action("shipping", e(data.footer.shippingTitle)) +
    action("returns", e(data.footer.returnsTitle)) +
    action("track", e(data.footer.trackingTitle)) +
    action("help", e(data.footer.contactTitle)) +
    '</div><div class="sign">' +
    e(f.signature) +
    I("heart") +
    "</div>";
  $(".copyright").innerHTML =
    "<span>© " +
    new Date().getFullYear() +
    " " +
    e(shop.name) +
    ". " +
    e(f.copyright) +
    '</span><a href="./admin/">Admin preview</a>';
}
function route(scroll = true) {
  if (modal.open) modal.close();
  const hash = location.hash,
    shopping = hash.startsWith("#shop/");
  $("#home").hidden = shopping;
  $("#catalog").hidden = !shopping;
  all("nav a").forEach((n) =>
    n.classList.toggle("active", (hash || "#home") === n.getAttribute("href")),
  );
  if (!shopping) {
    if (hash === "#3d" && data.animation.interactive) {
      history.replaceState(null, "", location.pathname + location.search);
      launch();
      return;
    }
    if (scroll && ["#categories", "#reviews", "#new"].includes(hash))
      $(hash).scrollIntoView();
    else if (scroll) window.scrollTo(0, 0);
    return;
  }
  let c;
  try {
    c = decodeURIComponent(hash.slice(6));
  } catch {
    c = "All";
  }
  const list = P.filter((p) => matches(p, c));
  let tags = [
    "All",
    "New Arrivals",
    "Newborn",
    ...new Set(P.map((p) => p.group)),
    "Sale",
  ];
  $("#catalog").innerHTML =
    `<div class="breadcrumb"><a href="#home">Home</a> / ${e(c)}</div><div class="catalog-top"><h1>${c === "All" ? e(data.navigation.allProducts) : e(c)}</h1><div class="tools-shop"><select id="fit" aria-label="Filter by size"><option value="">All sizes</option>${[...new Set(list.flatMap((p) => parts(p.sizes)))].map((s) => "<option>" + e(s) + "</option>").join("")}</select><select id="sort" aria-label="Sort products"><option>Featured</option><option>Price low to high</option><option>Price high to low</option></select></div></div><div class="filters">${tags.map(link).join("")}</div><div class="grid"></div>`;
  all(".filters a").forEach((a) =>
    a.classList.toggle("active", a.getAttribute("href") === hash),
  );
  const draw = () => {
    let direction = [0, 1, -1][$("#sort").selectedIndex];
    $("#catalog .grid").innerHTML =
      list
        .filter(
          (p) => !$("#fit").value || parts(p.sizes).includes($("#fit").value),
        )
        .sort((a, b) => (a.price - b.price) * direction)
        .map(card)
        .join("") ||
      '<div class="empty"><h3>' +
        (c === "Wishlist" ? "Your wishlist is empty" : "No matching pieces") +
        "</h3>" +
        btn("Shop All", "All") +
        "</div>";
  };
  $("#fit").onchange = $("#sort").onchange = draw;
  draw();
  if (scroll) window.scrollTo(0, 0);
}
function row(p) {
  return (
    '<button class="line" data-open="' +
    p.id +
    '"><img src="' +
    e(p.image) +
    '" alt=""><span>' +
    e(p.title) +
    money(p) +
    "</span>" +
    I("chevron-right") +
    "</button>"
  );
}
function toggle(id) {
  wishlist = wishlist.includes(id)
    ? wishlist.filter((x) => x !== id)
    : [...wishlist, id];
  counts();
  if (location.hash === "#shop/Wishlist" && !modal.open) route(false);
  const b = $(".savelink");
  if (b) {
    b.classList.toggle("saved", wishlist.includes(id));
    b.innerHTML =
      I("heart") +
      (wishlist.includes(id) ? "Saved to wishlist" : "Save to wishlist");
  }
}
function detail(id) {
  const p = product(id),
    sizes = parts(p.sizes);
  const filtered = $("#catalog").hidden ? "" : $("#fit")?.value;
  let size =
    sizes.length === 1 ? sizes[0] : sizes.includes(filtered) ? filtered : "";
  show(
    `<div class="detail"><img src="${e(p.image)}" alt="${e(p.title)}">${p.model === "Photo only" ? "" : '<button class="btn model-view" data-model="' + p.id + '">' + I("rotate-3d") + " " + e(data.animation.viewLabel) + "</button>"}<div class="pad">${title(p.title)}${money(p)}<p>${e(p.description)}</p><div class="between"><b>Choose size</b><button class="link" id="guide">Size guide</button></div><div class="sizes">${sizes.map((s) => '<button aria-pressed="' + (s === size) + '">' + e(s) + "</button>").join("")}</div><p id="sizeInfo" hidden>${e(shop.sizing)}</p><div class="notice" role="alert"></div><button class="btn" id="add" ${p.available ? "" : "disabled"}>${p.available ? e(data.checkout.addLabel) : "Sold Out"} ${I("bag")}</button><button class="savelink ${wishlist.includes(id) ? "saved" : ""}" data-save="${id}">${I("heart")}${wishlist.includes(id) ? "Saved to wishlist" : "Save to wishlist"}</button></div></div>`,
    "wide",
  );
  $("#guide").onclick = () => ($("#sizeInfo").hidden = !$("#sizeInfo").hidden);
  all(".sizes button").forEach(
    (b) =>
      (b.onclick = () => {
        size = b.textContent;
        all(".sizes button").forEach((x) =>
          x.setAttribute("aria-pressed", x === b),
        );
        $(".notice").textContent = "";
      }),
  );
  $("#add").onclick = () => {
    if (!size) {
      $(".notice").textContent = "Please choose a size.";
      return;
    }
    const item = bag.find((i) => i.id === id && i.size === size);
    if (item && item.qty === 20) {
      $(".notice").textContent = "The limit is 20 per size.";
      return;
    }
    if (item) item.qty++;
    else bag.push({ id, size, qty: 1 });
    counts();
    shoppingBag();
  };
}
function totals() {
  const sub = bag.reduce((n, i) => n + product(i.id).price * i.qty, 0),
    delivery =
      Math.round(sub * 100) >= Math.round(shop.shippingThreshold * 100)
        ? 0
        : shop.deliveryFee;
  return (
    '<div class="summary"><div class="between">Subtotal<span>' +
    price(sub) +
    '</span></div><div class="between">Shipping<span>' +
    (delivery ? price(delivery) : "Free") +
    '</span></div><div class="between"><b>Total</b><b>' +
    price(sub + delivery) +
    "</b></div></div>"
  );
}
function shoppingBag() {
  show(
    title("Shopping Bag") +
      (bag.length
        ? bag
            .map((item, n) => {
              const p = product(item.id);
              return `<div class="line"><img src="${e(p.image)}" alt=""><div>${e(p.title)}<small>${e(item.size)} · ${price(p.price * item.qty)}</small><div class="qty"><button aria-label="Decrease quantity" data-minus="${n}">${I("minus")}</button>${item.qty}<button aria-label="Increase quantity" data-plus="${n}" ${item.qty === 20 ? "disabled" : ""}>${I("plus")}</button></div></div><button aria-label="Remove ${e(p.title)}" data-remove="${n}">${I("trash-2")}</button></div>`;
            })
            .join("") +
          totals() +
          (data.checkout.enableOrders
            ? action("checkout", e(data.checkout.checkoutLabel), "btn")
            : "<p>" + e(data.checkout.closedNote) + "</p>") +
          action("gift", I("move-3d") + " Preview gift packaging", "savelink")
        : "<p>Your shopping bag is empty.</p>" + btn("Shop All", "All")),
  );
  all("[data-minus],[data-plus],[data-remove]").forEach(
    (b) =>
      (b.onclick = () => {
        const i = Number(Object.values(b.dataset)[0]);
        bag[i].qty += b.hasAttribute("data-plus") ? 1 : -1;
        if (b.hasAttribute("data-remove") || bag[i].qty < 1) bag.splice(i, 1);
        counts();
        shoppingBag();
      }),
  );
}
function submit(el, fn) {
  el.onsubmit = async (ev) => {
    ev.preventDefault();
    const b = el.querySelector(".btn");
    b.disabled = true;
    try {
      await fn(Object.fromEntries(new FormData(el)));
    } catch (err) {
      el.querySelector(".notice").textContent = err.message;
    } finally {
      b.disabled = false;
    }
  };
}
function checkout() {
  show(
    title(data.checkout.checkoutLabel) +
      "<p>" +
      e(data.checkout.paymentNote) +
      " · " +
      data.checkout.currency +
      '</p><form id="checkout"><p>Demo checkout with sample details. No order will be sent.</p>' +
      [
        ["name", "Full name"],
        ["email", "Email address", "email"],
        ["phone", "Phone number", "tel"],
        ["address", "Delivery address"],
        ["city", "City, region and postal code"],
      ]
        .map(
          ([k, label, t]) =>
            "<label>" +
            label +
            '<input required type="' +
            (t || "text") +
            '" name="' +
            k +
            '" maxlength="180"></label>',
        )
        .join("") +
      '<label class="check"><input type="checkbox" id="gift" ' +
      (gift ? "checked" : "") +
      '> Include gift packaging</label><textarea name="note" maxlength="250" aria-label="Gift note" placeholder="Optional gift note" ' +
      (gift ? "" : "hidden") +
      ">" +
      e(note) +
      "</textarea>" +
      totals() +
      '<div class="notice" role="alert"></div><button class="btn">' +
      e(data.checkout.payLabel) +
      "</button></form>" +
      action("bag", "Back to bag", "savelink"),
  );
  $("#gift").parentElement.hidden = !data.checkout.enableGifts;
  $("#gift").onchange = () => {
    gift = $("#gift").checked;
    $("textarea").hidden = !gift;
  };
  $("textarea").oninput = () => (note = $("textarea").value);
  submit($("#checkout"), async (vals) => {
    if (isDraft) throw Error("Preview only. Orders are disabled.");
    const result = await api("orders", "POST", {
      ...vals,
      gift,
      items: bag,
      currency: data.checkout.currency,
      version,
    });
    save("orders", [result.id, ...get("orders")]);
    bag = [];
    counts();
    gift = false;
    note = "";
    show(
      title("Demo order complete") +
        "<p>" +
        e(data.checkout.success) +
        "</p><h3>" +
        result.id +
        "</h3><p>Pay " +
        price(result.total) +
        " on delivery in the full store.</p>" +
        action("track", "Track order", "btn"),
    );
  });
}
function track(id = "") {
  show(
    title("Track Order") +
      '<form id="track"><p>Track a demo order from this tab.</p><label>Order number<input name="id" required placeholder="LB-XXXXXXXX" value="' +
      e(id || get("orders")[0] || "") +
      '"></label><label>Email address<input type="email" name="email" required></label><div class="notice" role="alert"></div><button class="btn">Find Order</button></form>',
  );
  submit($("#track"), async (v) => {
    const r = await api("track", "POST", v);
    show(
      title(r.id) +
        "<h3>" +
        e(r.status) +
        "</h3><p>" +
        new Date(r.created).toLocaleDateString() +
        "</p>" +
        r.items
          .map(
            (i) =>
              '<div class="line">' +
              i.qty +
              " × " +
              e(i.title) +
              " · " +
              e(i.size) +
              "</div>",
          )
          .join("") +
        '<div class="line">Total including shipping <b>' +
        format(r.total, r.items[0]?.currency || "USD") +
        "</b></div>" +
        action("track", "Track another order", "btn"),
    );
  });
}
async function preview(back = "") {
  show(
    title("Gift Packaging") +
      '<div class="gift-preview" role="img" aria-label="Blush gift box with satin gold ribbon"></div><p id="gift-tip">Add a gift box and a personal note at checkout.</p>' +
      (back || btn("Shop Gifts", "Gifts")) +
      (bag.length ? action("bag", "Return to bag", "savelink") : ""),
  );
  const host = $(".gift-preview");
  try {
    const m = await import("./motion.js");
    if (host.isConnected) {
      cleanup = m.present(host, data.animation);
      $("#gift-tip").textContent =
        "Drag to turn the box or tap to open it. Add a personal gift note at checkout.";
    }
  } catch {}
}
async function launch(p) {
  const back = p
    ? '<button class="btn" data-open="' + p.id + '">Back to product</button>'
    : "";
  if (p?.model === "Gift box") return preview(back);
  const release = await showFriend(
    p ? { ...data.animation, friendTitle: p.title } : data.animation,
    show,
    title,
    btn,
    p?.model,
    back,
  );
  if (release) cleanup = release;
}
const actions = {
  close: () => modal.close(),
  bag: shoppingBag,
  checkout,
  track: () => track(),

  gift: preview,
  friend: () => launch(),
  collections: () =>
    show(
      title(data.navigation.collectionHeading) +
        '<div class="collection-list">' +
        data.collections
          .map(
            (c) =>
              '<a class="line" href="' +
              href(c.collection) +
              '"><img alt="" src="' +
              e(c.image) +
              '"><span>' +
              e(c.title) +
              "</span>" +
              I("chevron-right") +
              "</a>",
          )
          .join("") +
        "</div>" +
        btn(data.navigation.allProducts, "All"),
    ),
  wishlist: () => {
    modal.close();
    if (location.hash === "#shop/Wishlist") route();
    location.hash = href("Wishlist");
  },
  account: () => {
    show(
      title("My Orders") +
        "<p>Recent orders on this device</p>" +
        get("orders")
          .map(
            (id) =>
              '<button class="line" data-order="' +
              e(id) +
              '">' +
              e(id) +
              I("chevron-right") +
              "</button>",
          )
          .join("") +
        action("track", "Track an order", "btn") +
        (data.navigation.showWishlist
          ? action("wishlist", "View wishlist", "savelink")
          : ""),
    );
    all("[data-order]").forEach(
      (b) => (b.onclick = () => track(b.dataset.order)),
    );
  },

  menu: () =>
    show(
      title("Menu") +
        '<a class="line" href="#home">' +
        e(data.navigation.home) +
        "</a>" +
        [
          [data.navigation.shopLink, data.navigation.shop],
          [data.navigation.arrivalsLink, data.navigation.arrivals],
          ["Newborn", "Newborn"],
          ["Sale", "Sale"],
        ]
          .map(
            ([target, label]) =>
              '<a class="line" href="' +
              href(target) +
              '">' +
              e(label) +
              I("chevron-right") +
              "</a>",
          )
          .join("") +
        click("collections", data.navigation.collections) +
        click("about", data.navigation.about) +
        (data.navigation.showOrders ? click("account", "My Orders") : "") +
        click("help", "Help"),
    ),
  search: () => {
    show(
      title("Search") +
        '<form id="finder"><input type="search" aria-label="Search products" placeholder="' +
        e(data.navigation.search) +
        '" autocomplete="off"></form><div class="searchlist"></div>',
    );
    const input = $("#finder input");
    input.focus();
    input.oninput = () => {
      const found = input.value
        ? search(input.value)
        : P.filter((p) => p.newArrival);
      $(".searchlist").innerHTML = found.length
        ? "<p>" +
          (input.value ? "Matching pieces" : "New arrivals") +
          "</p>" +
          found.slice(0, 6).map(row).join("") +
          btn(
            "View all results",
            input.value ? "Search: " + input.value : "All",
          )
        : "<p>No results. Try “romper”, “shoes” or “dress”.</p>";
    };
    input.oninput();
    $("#finder").onsubmit = (ev) => {
      ev.preventDefault();
      modal.close();
      location.hash = href(input.value ? "Search: " + input.value : "All");
    };
  },
  help: () =>
    show(
      title("How can we help?") +
        click("shipping", "Shipping & payment") +
        click("track", "Track an order") +
        click("size", "Size guide") +
        click("returns", "Returns & exchanges") +
        click("gift", "Gift packaging") +
        '<p style="margin-top:2em">Contact us<br><a class="link" href="mailto:' +
        e(shop.email) +
        '">' +
        e(shop.email) +
        "</a></p>",
    ),
};
for (const [key, heading, field] of [
  ["size", "Size Guide", "sizing"],
  ["returns", "Returns & Exchanges", "returns"],
  ["shipping", "Shipping & Payment", "shipping"],
  ["about", "Our Story", "about"],
  ["care", "Fabric Care", "care"],
  ["planet", "A Kinder Tomorrow", "planet"],
])
  actions[key] = () =>
    show(
      title(heading) +
        "<p>" +
        e(shop[field]) +
        (key === "shipping"
          ? " Standard shipping costs " +
            price(shop.deliveryFee) +
            " and is free from " +
            price(shop.shippingThreshold) +
            "."
          : "") +
        "</p>" +
        action("help", "Contact us", "link"),
    );
function bind() {
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest("button,a");
    if (!b) return;
    const d = b.dataset;
    if (b.tagName === "A" && modal.open) modal.close();
    if (d.do) actions[d.do]();
    if (d.open) detail(d.open);
    if (d.model) launch(product(d.model));
    if (d.save) toggle(d.save);
  });
  modal.onclick = (ev) => {
    if (ev.target === modal) modal.close();
  };
  modal.onclose = () => {
    suspend(false);
    cleanup();
    cleanup = () => {};
    inner.replaceChildren();
    if (location.hash === "#shop/Wishlist") route(false);
  };
  window.onhashchange = () => route();
  $("#subscribe").onsubmit = async (ev) => {
    ev.preventDefault();
    const form = ev.target;
    try {
      if (isDraft) throw Error("Preview only. Signup is disabled.");
      await api("subscribe", "POST", { email: form.elements.email.value });
      form.innerHTML = "<strong>" + e(data.footer.thanks) + "</strong>";
    } catch (err) {
      alertText(err.message);
    }
  };
}
async function init() {
  ({ data, version } = await (isDraft ? readDraft() : api("content")));
  P = data.products;
  shop = data.shop;
  bag = bag.filter(
    (i) =>
      product(i.id)?.available && parts(product(i.id).sizes).includes(i.size),
  );
  wishlist = wishlist.filter(product);
  bind();
  home();
  customize(data, href);
  route();
}
init().catch(() => {
  $(".hero-copy").innerHTML =
    "<h2>Unable to load the store</h2><p>Please refresh the page.</p>";
});
