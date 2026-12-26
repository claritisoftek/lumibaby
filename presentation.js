// SPDX-License-Identifier: GPL-3.0-or-later
import { $, all, e, icon as I } from "./common.js";
import { orderList } from "./options.js";
const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
export const isDraft =
  window.parent !== window && location.search.includes("draft=1");
export function readDraft() {
  return new Promise((resolve) => {
    function accept(event) {
      if (
        event.origin !== location.origin ||
        event.source !== parent ||
        event.data?.type !== "lumibaby-preview"
      )
        return;
      removeEventListener("message", accept);
      resolve({ data: event.data.data, version: -1 });
    }
    addEventListener("message", accept);
    parent.postMessage({ type: "lumibaby-ready" }, location.origin);
  });
}
let stage = null,
  paused = false;
const fonts = {
  "DM Sans": "DM",
  Manrope: "Manrope",
  Lora: "Lora",
  Georgia: "Georgia",
};
export function customize(data, href) {
  const {
    theme: t,
    layout: l,
    navigation: n,
    animation: a,
    footer: f,
    checkout: c,
  } = data;
  const root = document.documentElement;
  paused = !a.autoPlay || reduced;
  for (const k of [
    "primary",
    "heading",
    "ink",
    "background",
    "accent",
    "buttonInk",
    "band",
  ])
    root.style.setProperty("--" + k, t[k]);
  root.style.setProperty("--gift-ribbon", a.giftRibbon);
  root.style.setProperty("--gift-box", a.giftBox);
  const style = {
    "--radius": t.rounding + "px",
    "--round":
      t.buttonShape === "Pill"
        ? "100px"
        : t.buttonShape === "Rounded"
          ? "14px"
          : "2px",
    "--title-font": fonts[t.typeface],
    "--body-font": fonts[t.bodyFont],
    "--hero-x": l.heroPosition + "%",
  };
  for (const [k, v] of Object.entries(style)) root.style.setProperty(k, v);
  root.classList.toggle("mark-only", !t.useWordmark);
  root.classList.toggle("playful", !paused);
  $("link[rel=icon]").href = t.image;
  $(".logo").setAttribute("aria-label", data.shop.name + " home");
  $(".announcement").hidden = !l.showAnnouncement;
  $(".hero").hidden = !l.showHero;
  $(".campaign").alt = l.heroAlt;
  $(".curve path").setAttribute("fill", t.background);
  $(".seal").hidden = !l.showSticker;
  $(".seal span").innerHTML = e(l.sticker).replaceAll("\n", "<br>");
  $(".hero").classList.toggle("with-plush", a.showFriend);
  const nav = $("nav").children;
  [n.home, n.shop, n.arrivals, n.collections, n.about].forEach(
    (v, i) => (nav[i].textContent = v),
  );
  nav[1].href = href(n.shopLink);
  nav[2].href = href(n.arrivalsLink);
  $("#search").hidden = !n.showSearch;
  $("[data-do=account]").hidden = !n.showOrders;
  $("[data-do=wishlist]").hidden = !n.showWishlist;
  $(".footer-wish").hidden = !n.showWishlist;
  $("#search span").textContent = n.search;
  const blocks = {
    Categories: $("#categories"),
    Favorites: $("#new"),
    Offers: $(".promos"),
    Benefits: $(".perks"),
    Reviews: $(".reviews"),
  };
  for (const k of orderList(l.sectionOrder)) {
    const section = blocks[k];
    if (!section) continue;
    section.hidden =
      !l["show" + k] ||
      (k === "Favorites" && !data.products.some((p) => p.bestSeller)) ||
      (k === "Offers" && data.banners.length <= 1);
    $("#home").append(section);
  }
  $("#categories h2").firstChild.textContent = l.categoriesTitle + " ";
  $("#new h2").firstChild.textContent = l.favoritesTitle + " ";
  $("#new .section-head p").textContent = l.favoritesSubtitle;
  $(".reviews h2").firstChild.textContent = l.reviewsTitle + " ";
  $(".newsletter").hidden = !l.showNewsletter;
  $("#join h2").textContent = f.newsletterTitle;
  $("#join p").textContent = f.newsletterText;
  $("#subscribe .btn").textContent = f.subscribe;
  if (!c.enableGifts) document.body.classList.add("no-gifts");
  const categories = $(".categories");
  categories.style.setProperty("--count", Math.min(7, data.categories.length));
  categories.classList.toggle("custom", data.categories.length !== 7);
  if (data.banners.length === 2) $(".promos").classList.add("one");
  if (l.showHero && (a.showFriend || a.ornaments)) createStage(a);
  if (a.tilt && !reduced) tilt();
  if (a.entrances && !paused && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries)
          if (isIntersecting) {
            target.classList.add("arrive");
            io.unobserve(target);
          }
      },
      { threshold: 0.08 },
    );
    all(".category,.card,.promo,.perks button,.quotes article").forEach(
      (el, i) => {
        el.style.setProperty("--delay", (i % 5) * 52 + "ms");
        io.observe(el);
      },
    );
  }
}
function tilt() {
  const events = new WeakMap();
  document.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || paused) return;
    const el = e.target.closest(".card-link,.category,.promo");
    if (!el) return;
    if (!events.has(el)) {
      el.addEventListener("pointerleave", () => {
        el.style.setProperty("--rx", "0deg");
        el.style.setProperty("--ry", "0deg");
      });
      events.set(el, true);
    }
    const r = el.getBoundingClientRect(),
      strength = el.matches(".promo") ? 4 : 15;
    el.style.setProperty(
      "--rx",
      (0.5 - (e.clientY - r.top) / r.height) * strength + "deg",
    );
    el.style.setProperty(
      "--ry",
      ((e.clientX - r.left) / r.width - 0.5) * strength + "deg",
    );
  });
}
async function createStage(a) {
  const hero = $(".hero");
  const host = document.createElement("div");
  host.className = "toy-stage";
  host.setAttribute("aria-hidden", "true");
  hero.append(host);
  const hit = document.createElement("button");
  if (a.showFriend && a.interactive) {
    hit.className = "friend-hit";
    hit.dataset.do = "friend";
    hit.innerHTML = "<span>" + I("rotate-3d") + e(a.viewLabel) + "</span>";
    hero.append(hit);
  }
  const player = document.createElement("button");
  player.className = "play-toggle";
  hero.append(player);
  function render() {
    player.setAttribute(
      "aria-label",
      paused ? "Play animation" : "Pause animation",
    );
    player.title = player.getAttribute("aria-label");
    player.innerHTML = paused
      ? '<svg viewBox="0 0 24 24"><path d="M6 3L21 12 6 21Z"/></svg>'
      : '<svg viewBox="0 0 24 24"><rect x="5" y="4" width="5" height="16" rx="2"/><rect x="14" y="4" width="5" height="16" rx="2"/></svg>';
    document.documentElement.classList.toggle("playful", !paused);
    stage?.pause(paused);
  }
  player.onclick = () => {
    paused = !paused;
    render();
  };
  render();
  try {
    const m = await import("./motion.js");
    stage = m.nursery(host, a, { start: !paused });
    render();
    if ($("#modal").open) suspend(true);
  } catch {
    hit.remove();
    player.remove();
    host.remove();
  }
}
export function suspend(value) {
  stage?.pause(paused || value);
}
export async function showFriend(
  cfg,
  show,
  title,
  btn,
  model = cfg.friend,
  back = "",
) {
  const options = { ...cfg, friend: model };
  const button = (key, name, icon) =>
    '<button data-orbit="' +
    key +
    '" aria-label="' +
    name +
    '" title="' +
    name +
    '">' +
    I(icon) +
    "</button>";
  show(
    '<div class="friend-modal">' +
      title(cfg.friendTitle) +
      '<div class="orbit" tabindex="0" aria-label="Drag to rotate the ' +
      e(model.toLowerCase()) +
      ' or use the arrow keys"></div><div class="orbit-controls">' +
      button("left", "Turn left", "chevron-left") +
      button("out", "Zoom out", "minus") +
      button("home", "Reset view", "rotate-3d") +
      button("in", "Zoom in", "plus") +
      button("right", "Turn right", "chevron-right") +
      "</div><p>Drag to rotate. " +
      (paused ? "" : "Tap to wave.") +
      "</p>" +
      (back || btn(cfg.friendButton, cfg.destination)) +
      "</div>",
    "compact",
  );
  const host = $(".orbit");
  try {
    const m = await import("./motion.js");
    if (!host.isConnected) return;
    const view = m.nursery(host, options, { solo: true, start: !paused });
    const fn = {
      left: () => view.rotate(-0.48),
      right: () => view.rotate(0.48),
      in: () => view.zoom(0.14),
      out: () => view.zoom(-0.14),
      home: () => view.reset(),
    };
    all("[data-orbit]").forEach((b) => (b.onclick = fn[b.dataset.orbit]));
    host.onkeydown = (e) => {
      const action = {
        ArrowLeft: "left",
        ArrowRight: "right",
        "+": "in",
        "-": "out",
        Home: "home",
      }[e.key];
      if (action) {
        e.preventDefault();
        fn[action]();
      }
    };
    return view.stop;
  } catch {
    host.textContent = "3D preview unavailable on this device.";
  }
}
