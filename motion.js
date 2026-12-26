// SPDX-License-Identifier: GPL-3.0-or-later
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
function setup(host) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(1.75, devicePixelRatio));
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(32, 1, 0.1, 100);
  cam.position.z = 8;
  const sun = new T.DirectionalLight(0xfff2d5, 2.6);
  sun.position.set(4, 6, 4);
  const back = new T.DirectionalLight(0xffd390, 3.6);
  back.position.set(-4, 3, -4);
  const left = new T.DirectionalLight(0xffffff, 1.35);
  left.position.set(-4, -1, 4);
  scene.add(sun, back, left, new T.HemisphereLight(0xfffcf0, 0xefae8e, 1.42));
  host.append(renderer.domElement);
  function resize() {
    const w = host.offsetWidth,
      h = host.offsetHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
  }
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  let id = 0,
    last = -100;
  function play(fn) {
    const update = (t) => {
      id = requestAnimationFrame(update);
      if (
        t - last < 32 ||
        !host.offsetWidth ||
        host.getBoundingClientRect().bottom < 0 ||
        host.getBoundingClientRect().top > innerHeight
      )
        return;
      last = t;
      fn(t / 1000);
      renderer.render(scene, cam);
    };
    update(0);
  }
  function stop() {
    cancelAnimationFrame(id);
    observer.disconnect();
    scene.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
    renderer.dispose();
    renderer.domElement.remove();
  }
  return { scene, cam, stop, play };
}
// A strip swept along a curved centerline, with a twisting ribbon normal.
function strip(length, center, width, steps = 44) {
  const pos = [],
    idx = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps,
      a = center(u),
      b = width(u);
    pos.push(...a.clone().add(b).toArray(), ...a.clone().sub(b).toArray());
    const n = i * 2;
    if (i) idx.push(n - 2, n - 1, n, n - 1, n + 1, n);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const vec = (...a) => new T.Vector3(...a);
const satin = () =>
  new T.MeshStandardMaterial({
    color: 0xd79948,
    metalness: 0.46,
    roughness: 0.28,
    side: T.DoubleSide,
  });
export function present(host, settings = {}) {
  if (typeof WebGL2RenderingContext === "undefined") return cssGift(host);
  let rig;
  try {
    rig = setup(host);
  } catch {
    return cssGift(host);
  }
  const { scene, cam, stop, play } = rig;
  scene.background = new T.Color(0xffefe5);
  const box = new T.Group(),
    lid = new T.Group();
  scene.add(box);
  box.add(lid);
  box.position.y = -0.43;
  const blush = new T.MeshStandardMaterial({
      color: settings.giftBox || 0xe7aba1,
      roughness: 0.66,
    }),
    ivory = blush.clone();
  ivory.color.set(0xf3c0b1);
  const gold = satin();
  gold.color.set(settings.giftRibbon || 0xd79948);
  function block(parent, mat, x, y, z, w, h, d, r = 0.032) {
    const mesh = new T.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  block(box, blush, 0, -0.63, 0, 2.6, 0.12, 2);
  for (let n of [-1, 1]) {
    block(box, blush, 0, 0, n * 0.96, 2.6, 1.32, 0.09);
    block(box, blush, n * 1.255, 0, 0, 0.09, 1.32, 1.93);
    block(box, gold, 0, 0, n * 1.011, 0.25, 1.33, 0.026, 0.01);
    block(box, gold, n * 1.306, 0, 0, 0.026, 1.33, 0.25, 0.01);
  }
  block(box, ivory, 0, 0.43, 0, 2.38, 0.11, 1.79);
  block(lid, ivory, 0, 0, 0, 2.72, 0.34, 2.12, 0.05);
  block(lid, gold, 0, 0.01, 0, 0.25, 0.36, 2.14);
  block(lid, gold, 0, 0.01, 0, 2.74, 0.35, 0.25);
  for (const n of [-1, 1]) {
    const bow = strip(
      1,
      (t) =>
        vec(
          n * 0.98 * Math.sin(Math.PI * t),
          0.24 +
            0.21 * Math.sin(Math.PI * t) +
            0.21 * Math.sin(2 * Math.PI * t),
          n * 0.21 * Math.sin(t * Math.PI),
        ),
      (t) => vec(0.035 * Math.cos(6 * t), 0.045 * Math.sin(t * 6), 0.15),
    );
    lid.add(new T.Mesh(bow, gold));
    const tail = strip(
      1,
      (t) => vec(n * 0.84 * t, 0.234 + 0.06 * Math.sin(t * 5), t * 0.94),
      (t) => vec(0.108, 0, -n * 0.096),
    );
    lid.add(new T.Mesh(tail, gold));
  }
  block(lid, gold, 0, 0.29, 0, 0.37, 0.26, 0.43, 0.12);
  const floor = new T.Mesh(
    new T.CircleGeometry(1, 64),
    new T.MeshBasicMaterial({
      color: 0xbd8469,
      transparent: true,
      opacity: 0.23,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.72;
  floor.scale.set(1.7, 1.3, 1);
  box.add(floor);
  let open = 0,
    amount = 0,
    angle = -0.45,
    drag = null,
    auto = !reduced && settings.autoPlay !== false;
  host.onpointerdown = (e) => {
    host.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, angle };
    auto = false;
  };
  host.onpointermove = (e) => {
    if (drag) angle = drag.angle + (e.clientX - drag.x) / 105;
  };
  host.onpointerup = (e) => {
    if (drag && Math.abs(drag.x - e.clientX) < 6) open = 1 - open;
    drag = null;
  };
  host.tabIndex = 0;
  host.setAttribute("role", "button");
  host.onkeydown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      open = 1 - open;
    }
    if (e.key.startsWith("Arrow")) {
      auto = false;
      angle += e.key === "ArrowRight" ? 0.3 : -0.3;
    }
  };
  cam.position.z = 7.6;
  play((t) => {
    amount += (open - amount) * (reduced ? 1 : 0.105);
    box.rotation.order = "YXZ";
    box.rotation.x = 0.32;
    box.rotation.y = angle + (auto ? 0.32 * Math.sin(0.82 * t) : 0);
    box.rotation.order = "XYZ";
    lid.position.set(0, 0.73 + amount * 0.94, -amount * 0.29);
    lid.rotation.x = -0.24 * amount;
    lid.rotation.z = 0.08 * amount;
  });
  return stop;
}
// CSS perspective preserves an interactive preview on devices without WebGL.
function cssGift(host) {
  host.classList.add("gift-css");
  host.innerHTML =
    '<div class="parcel"><div class="walls"><b></b><b></b><b></b><b></b><b></b></div><div class="parcel-top"><b></b><b></b><b></b><b></b><b></b></div></div>';
  const item = host.querySelector(".parcel");
  host.tabIndex = 0;
  host.setAttribute("role", "button");
  let angle = -26,
    last = null;
  function turn() {
    item.style.transform = "rotateX(-19deg) rotateY(" + angle + "deg)";
  }
  const open = () => item.classList.toggle("opened");
  host.onpointerdown = (e) => {
    host.setPointerCapture(e.pointerId);
    last = { x: e.clientX, a: angle };
  };
  host.onpointermove = (e) => {
    if (last) {
      angle = last.a + (e.clientX - last.x) * 0.7;
      turn();
    }
  };
  host.onpointerup = (e) => {
    if (last && Math.abs(last.x - e.clientX) < 6) open();
    last = null;
  };
  host.onkeydown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      open();
    } else if (e.key.startsWith("Arrow")) {
      angle += e.key === "ArrowRight" ? 14 : -14;
      turn();
    }
  };
  turn();
  return () => host.replaceChildren();
}
export { nurseryScene, paintScene } from "./nursery.js";

import {
  nurseryScene as buildNursery,
  paintScene as paintSoftware,
} from "./nursery.js";
export function nursery(host, cfg, { solo = false, start = true } = {}) {
  const view = buildNursery(cfg, solo);
  let gl = null,
    canvas = document.createElement("canvas");
  if (typeof WebGL2RenderingContext !== "undefined") {
    try {
      gl = new T.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      });
      gl.shadowMap.enabled = true;
      gl.shadowMap.type = T.PCFShadowMap;
    } catch {
      canvas = document.createElement("canvas");
    }
  }
  const ctx = gl ? null : canvas.getContext("2d");
  canvas.setAttribute("aria-hidden", "true");
  host.append(canvas);
  let width = 1,
    height = 1,
    time = 0,
    aim = 0,
    target = 0,
    angle = -0.15,
    zoom = 1,
    tilt = 0,
    drag = null,
    active = start && !reduced,
    last = 0,
    wave = -10,
    raf = 0,
    visible = true,
    ended = false;
  const draw = () => {
    view.pose(
      time,
      width / height,
      aim,
      Math.max(
        0,
        Math.sin(Math.max(0, Math.min(1, (time - wave) / 2)) * Math.PI),
      ),
      angle + (solo && active ? 0.21 * Math.sin(time * 0.92) : 0),
      zoom,
      tilt,
    );
    if (gl) gl.render(view.scene, view.cam);
    else paintSoftware(ctx, view.scene, width / height, canvas.height);
  };
  function size() {
    width = host.clientWidth || 1;
    height = host.clientHeight || 1;
    const scale = Math.min(
      window.devicePixelRatio || 1,
      gl ? 1.65 : 1.12,
      (gl ? 2200 : 1500) / width,
    );
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    if (gl) gl.setSize(canvas.width, canvas.height, false);
    draw();
  }
  function tick(t) {
    raf = 0;
    if (ended || !visible || !active) return;
    if (t - last >= (gl ? 32 : 45)) {
      time += (Math.min((t - last) / 1000, 0.07) * cfg.speed) / 100;
      aim += (target - aim) * 0.12;
      last = t;
      draw();
    }
    raf = requestAnimationFrame(tick);
  }
  function wake() {
    if (!raf && visible && active && !ended) raf = requestAnimationFrame(tick);
  }
  const resize = new ResizeObserver(size),
    observer = new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      wake();
    });
  resize.observe(host);
  observer.observe(host);
  size();
  wake();
  const eventHost = solo ? host : host.parentElement;
  function down(e) {
    host.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, angle, tilt };
  }
  function move(e) {
    if (drag) {
      angle = drag.angle + (e.clientX - drag.x) * 0.016;
      tilt = T.MathUtils.clamp(
        drag.tilt + (e.clientY - drag.y) * 0.009,
        -0.51,
        0.55,
      );
      draw();
    } else if (!solo && cfg.interactive) {
      const r = host.getBoundingClientRect();
      target = ((e.clientX - r.x) / r.width - 0.58) * 1.8;
    }
  }
  function up(e) {
    if (drag && Math.abs(e.clientX - drag.x) < 4 && active) wave = time;
    drag = null;
  }
  function leave() {
    target = 0;
  }
  function enter() {
    if (active && cfg.interactive) wave = time;
  }
  const touch = eventHost.querySelector(".friend-hit");
  if (solo) {
    host.addEventListener("pointerdown", down);
    host.addEventListener("pointerup", up);
    host.addEventListener("pointercancel", up);
  } else touch?.addEventListener("pointerenter", enter);
  eventHost.addEventListener("pointermove", move);
  eventHost.addEventListener("pointerleave", leave);
  return {
    pause(val) {
      active = !val;
      if (!active) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else wake();
    },
    rotate(diff) {
      angle += diff;
      draw();
    },
    zoom(diff) {
      zoom = T.MathUtils.clamp(zoom + diff, 0.68, 1.28);
      draw();
    },
    reset() {
      angle = -0.15;
      zoom = 1;
      tilt = 0;
      draw();
    },
    stop() {
      ended = true;
      cancelAnimationFrame(raf);
      resize.disconnect();
      observer.disconnect();
      touch?.removeEventListener("pointerenter", enter);
      eventHost.removeEventListener("pointermove", move);
      eventHost.removeEventListener("pointerleave", leave);
      host.removeEventListener("pointerdown", down);
      host.removeEventListener("pointerup", up);
      host.removeEventListener("pointercancel", up);
      view.dispose();
      gl?.dispose();
      canvas.remove();
    },
  };
}
