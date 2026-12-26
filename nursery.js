// SPDX-License-Identifier: GPL-3.0-or-later
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// All ornaments share one orthographic camera. Units in the hero are percentages of its height.
const tau = Math.PI * 2;
function group(parent, x = 0, y = 0, z = 0) {
  const part = new T.Group();
  part.position.set(x, y, z);
  parent.add(part);
  return part;
}
function seedRandom(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function studio() {
  const sphere = new T.SphereGeometry(1, 32, 24);
  const colors = new Map();
  const fleece = new T.BufferGeometry();
  const points = [],
    random = seedRandom(198);
  for (let i = 0; i < 3300; i++) {
    const z = random() * 2 - 1,
      a = tau * random(),
      r = Math.sqrt(1 - z * z),
      p = 1 + random() * 0.026;
    points.push(r * Math.cos(a) * p, z * p, r * Math.sin(a) * p);
  }
  fleece.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  function surface(c) {
    if (!colors.has(c))
      colors.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.93 }));
    return colors.get(c);
  }
  function piece(parent, geometry, c, x, y, z, w = 1, h = w, d = w) {
    const mesh = new T.Mesh(geometry, surface(c));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function ball(parent, c, x, y, z, w, h = w, d = w, furry = false) {
    const mesh = piece(parent, sphere, c, x, y, z, w, h, d);
    mesh.userData.shape = "ball";
    if (furry) {
      const hair = new T.Points(
        fleece,
        new T.PointsMaterial({
          color: c,
          size: 1.75,
          sizeAttenuation: false,
          opacity: 0.32,
          transparent: true,
          depthWrite: false,
        }),
      );
      mesh.add(hair);
      mesh.userData.fur = true;
    }
    return mesh;
  }
  function thread(parent, c, start, end, r = 0.014) {
    const a = new T.Vector3(...start),
      b = new T.Vector3(...end),
      mid = a.clone().lerp(b, 0.5);
    const stick = piece(
      parent,
      new T.CylinderGeometry(r, r, a.distanceTo(b), 10),
      c,
      ...mid.toArray(),
    );
    stick.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      b.sub(a).normalize(),
    );
    stick.userData = { shape: "line", a: start, b: end, r };
    return stick;
  }
  function bunny(parent, accent, kind) {
    const root = group(parent);
    const honey = kind === "Teddy",
      fur = honey ? "#cb9164" : "#f7e4cb",
      nose = "#754938",
      ink = "#40271e";
    const body = ball(root, fur, 0, -0.58, 0, 0.67, 0.74, 0.54, true);
    ball(root, "#fff3df", 0, -0.62, 0.32, 0.49, 0.54, 0.24, true);
    ball(root, fur, 0, -0.94, -0.54, 0.25, 0.24, 0.24, true);
    const head = group(root, 0, 0.47, 0.07);
    const eyes = [],
      ears = [],
      arms = [];
    for (const s of [-1, 1]) {
      const ear = group(head, s * 0.64, 0.32, -0.13);
      ears.push(ear);
      if (honey) {
        ball(ear, fur, s * 0.05, 0.25, -0.04, 0.32, 0.32, 0.2, true);
        ball(ear, "#f5bf98", s * 0.05, 0.25, 0.09, 0.2, 0.2, 0.085);
      } else {
        ear.rotation.z = s * 0.23;
        ball(ear, fur, s * 0.18, -0.53, 0.008, 0.295, 0.805, 0.21, true);
        ball(ear, "#ecaf9b", s * 0.21, -0.58, 0.146, 0.176, 0.62, 0.075);
      }
      const arm = group(root, s * 0.52, -0.29, 0.015);
      arm.rotation.z = s * 0.47;
      arms.push(arm);
      ball(arm, fur, 0, -0.25, 0.04, 0.215, 0.43, 0.225, true);
      const paw = group(root, s * 0.485, -1, 0.33);
      paw.rotation.z = s * 0.28;
      ball(paw, fur, 0, 0, 0, 0.336, 0.41, 0.345, true);
      ball(paw, "#e4aa8c", 0, -0.055, 0.275, 0.185, 0.205, 0.088);
      for (let j = -1; j <= 1; j++)
        ball(
          paw,
          "#e4aa8c",
          j * 0.112,
          0.161 - 0.024 * j * j,
          0.279,
          0.049,
          0.059,
          0.04,
        );
    }
    ball(head, fur, 0, 0.008, 0, 0.87, 0.76, 0.675, true);
    for (const s of [-1, 1]) {
      const eye = group(head, s * 0.308, 0.02, 0.636);
      eyes.push(eye);
      ball(eye, ink, 0, 0, 0, 0.075, 0.09, 0.052);
      ball(eye, "#fff8ef", -0.019, 0.034, 0.045, 0.019);
      const cheek = ball(
        head,
        "#f1ab95",
        s * 0.484,
        -0.145,
        0.539,
        0.135,
        0.056,
        0.027,
      );
      cheek.rotation.y = s * 0.63;
    }
    ball(head, "#fff0d9", 0, -0.166, 0.596, 0.335, 0.234, 0.153, true);
    ball(head, nose, 0, -0.085, 0.757, 0.087, 0.058, 0.048);
    thread(head, nose, [0, -0.112, 0.756], [0, -0.202, 0.756], 0.011);
    for (const s of [-1, 1]) {
      thread(head, nose, [0, -0.202, 0.755], [s * 0.066, -0.237, 0.748], 0.011);
      thread(
        head,
        nose,
        [s * 0.066, -0.237, 0.748],
        [s * 0.125, -0.2, 0.742],
        0.011,
      );
    }
    const collar = ball(root, accent, 0, -0.16, 0.028, 0.62, 0.195, 0.525);
    const bow = group(root, 0.174, -0.313, 0.581);
    bow.rotation.z = -0.13;
    for (const s of [-1, 1]) {
      ball(bow, accent, 0.131 * s, 0, 0, 0.152, 0.116, 0.068).rotation.z =
        0.18 * s;
      ball(
        bow,
        accent,
        0.092 * s,
        -0.122,
        -0.03,
        0.056,
        0.168,
        0.049,
      ).rotation.z = s * 0.42;
    }
    ball(bow, accent, 0, 0, 0.048, 0.078, 0.082, 0.07);
    function pose(t, attention, interactive) {
      head.rotation.z = 0.045 + 0.057 * Math.sin(t * 1.13) - attention * 0.13;
      head.rotation.y = 0.1 * Math.sin(t * 0.93) + attention * 0.22;
      head.position.y = 0.47 + 0.018 * Math.sin(t * 2);
      const blink =
        1 - 0.96 * Math.pow(Math.max(0, Math.cos(1.45 * t + 1)), 92);
      eyes.forEach((eye) => (eye.scale.y = blink));
      arms[1].rotation.z = 0.47 + interactive * (1.7 + 0.29 * Math.sin(t * 7));
      ears.forEach(
        (ear, i) =>
          (ear.rotation.z =
            (i ? 1 : -1) *
            ((honey ? 0 : 0.235) + 0.055 * Math.sin(t * 1.9 + i))),
      );
      body.scale.y = 0.74 + 0.01 * Math.sin(2 * t);
      collar.position.y = -0.16 + Math.sin(t * 2) * 0.012;
    }
    return { root, pose };
  }
  function ornament(world, kind, length, c) {
    const pivot = group(world);
    thread(pivot, "#ad8051", [0, 4, 0], [0, -length, 0], 0.135);
    for (let i = 0; i < 3; i++)
      ball(
        pivot,
        ["#d4aa78", "#f9ead4", c][i],
        0,
        7.8 - length + i * 2.3,
        0,
        i === 1 ? 1.37 : 0.96,
      );
    const charm = group(pivot, 0, -length, 0);
    if (kind === "cloud") {
      const ivory = "#fff8e9";
      for (const [x, y, r] of [
        [-5, 0.2, 3.6],
        [-1, 1.65, 4.7],
        [3, 0.2, 3.95],
        [6, -0.45, 2.9],
      ])
        ball(charm, ivory, x, y, 0, r, r, r * 0.65, true);
      ball(charm, ivory, 0, -1, 0, 7.9, 3.15, 2.8, true);
    } else {
      const shape = new T.Shape();
      const poly = [];
      for (let i = 0; i < 10; i++) {
        const a = Math.PI * 0.5 + (tau * i) / 10,
          r = i % 2 ? 2.35 : 4.28;
        poly.push([Math.cos(a) * r, Math.sin(a) * r]);
        if (!i) shape.moveTo(...poly[i]);
        else shape.lineTo(...poly[i]);
      }
      shape.closePath();
      const geom = new T.ExtrudeGeometry(shape, {
        depth: 1.2,
        bevelSize: 0.72,
        bevelThickness: 0.97,
        bevelSegments: 7,
      });
      const star = piece(charm, geom, c, 0, 0, -0.6);
      star.userData = { shape: "star", poly };
      for (let i = 0; i < 10; i++) {
        const [x, y] = poly[i],
          [u, v] = poly[(i + 1) % 10];
        for (let j = 0; j < 3; j++)
          ball(
            charm,
            "#ffefd2",
            (x + ((u - x) * j) / 3) * 0.92,
            (y + ((v - y) * j) / 3) * 0.92,
            1.57,
            0.098,
          );
      }
    }
    return { pivot, charm };
  }
  function swing(world, cfg) {
    const pivot = group(world);
    const base = group(pivot);
    const wood = "#bc8859",
      wire = "#ae7c46";
    for (const s of [-1, 1]) {
      thread(base, wire, [s * 1.07, -1.52, 0], [s * 0.85, 5, 0], 0.029);
      for (let i = 0; i < 3; i++)
        ball(
          base,
          [wood, cfg.ribbon, "#fff0d4"][i],
          s * (0.968 - 0.006 * i),
          1.52 + i * 0.23,
          0,
          0.101,
        );
      ball(base, wood, 1.08 * s, -1.51, 0, 0.102);
    }
    const seat = piece(
      base,
      new RoundedBoxGeometry(2.55, 0.154, 1.08, 4, 0.072),
      wood,
      0,
      -1.39,
      0,
    );
    seat.userData = { shape: "seat" };
    const model = bunny(base, cfg.ribbon, cfg.friend);
    return { pivot, base, model };
  }
  return { bunny, ornament, swing };
}

// Software rendering for browsers that do not expose WebGL. Project the same articulated 3D
// model using its world transforms and the projected principal axes of each ellipsoid.
export function paintScene(ctx, world, aspect, height) {
  const unit = height / 100,
    W = height * aspect;
  ctx.clearRect(0, 0, W, height);
  world.updateMatrixWorld(true);
  const parts = [],
    pos = new T.Vector3();
  world.traverseVisible((o) => {
    if (o.userData.shape) parts.push(o);
  });
  parts.sort((a, b) => a.matrixWorld.elements[14] - b.matrixWorld.elements[14]);
  for (const part of parts) {
    const m = part.matrixWorld.elements,
      info = part.userData,
      base = part.material.color;
    const pt = (arr) => {
      pos.fromArray(arr).applyMatrix4(part.parent.matrixWorld);
      return [W / 2 + unit * pos.x, height / 2 - unit * pos.y];
    };
    const col = (t) => base.clone().multiplyScalar(t).getStyle();
    ctx.save();
    if (info.shape === "line") {
      ctx.beginPath();
      ctx.moveTo(...pt(info.a));
      ctx.lineTo(...pt(info.b));
      ctx.lineWidth = 2 * unit * info.r * Math.hypot(m[0], m[1], m[2]);
      ctx.strokeStyle = col(0.91);
      ctx.lineCap = "round";
      ctx.stroke();
    } else {
      ctx.translate(W / 2 + m[12] * unit, height / 2 - m[13] * unit);
      if (info.shape === "ball") {
        const xx = m[0] ** 2 + m[4] ** 2 + m[8] ** 2,
          yy = m[1] ** 2 + m[5] ** 2 + m[9] ** 2,
          xy = -(m[0] * m[1] + m[4] * m[5] + m[8] * m[9]);
        const delta = Math.hypot(xx - yy, 2 * xy),
          a = Math.atan2(2 * xy, xx - yy) / 2;
        const w = unit * Math.sqrt((xx + yy + delta) / 2),
          h = unit * Math.sqrt(Math.max(0.000001, (xx + yy - delta) / 2));
        ctx.rotate(a);
        ctx.scale(w, h);
        ctx.rotate(-a);
        const light = ctx.createRadialGradient(-0.31, -0.52, 0.02, 0, 0, 1);
        light.addColorStop(0, col(1.27));
        light.addColorStop(0.69, col(0.96));
        light.addColorStop(1, col(0.66));
        ctx.beginPath();
        ctx.arc(0, 0, 1, 0, tau);
        ctx.fillStyle = light;
        ctx.fill();
        if (info.fur) {
          const rand = seedRandom(73);
          for (let i = 0; i < 230; i++) {
            const r = rand() * 0.12 + 0.9,
              a = rand() * tau;
            ctx.fillStyle = i % 2 ? "#fffde945" : "#a685631a";
            ctx.fillRect(r * Math.sin(a), r * Math.cos(a), 0.025, 0.03);
          }
        }
      } else {
        ctx.transform(
          m[0] * unit,
          -m[1] * unit,
          m[4] * unit,
          -m[5] * unit,
          0,
          0,
        );
        ctx.fillStyle = col(0.95);
        ctx.beginPath();
        if (info.shape === "star") {
          ctx.moveTo(...info.poly[0]);
          for (const p of info.poly) ctx.lineTo(...p);
          ctx.closePath();
          ctx.strokeStyle = col(0.8);
          ctx.lineJoin = "round";
          ctx.lineWidth = 1;
          ctx.stroke();
        } else ctx.roundRect(-1.27, -0.084, 2.54, 0.18, 0.06);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
export function nurseryScene(cfg, solo = false) {
  const scene = new T.Scene(),
    art = studio();
  const cam = new T.OrthographicCamera(-50, 50, 50, -50, 1, 600);
  cam.position.z = 210;
  const sun = new T.DirectionalLight(0xfff3e1, 2.1);
  sun.position.set(-55, 90, 120);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {
    near: 0.1,
    far: 400,
    top: 54,
    bottom: -54,
    left: -54,
    right: 54,
  });
  sun.shadow.normalBias = 0.065;
  sun.shadow.bias = -0.00016;
  sun.shadow.radius = 3;
  const rim = new T.DirectionalLight(0xffe2c3, 1.67);
  rim.position.set(45, 37, -46);
  scene.add(
    sun,
    rim,
    new T.HemisphereLight(0xfffafa, 0xe4b49d, 1.7),
    sun.target,
  );
  const set = solo ? null : art.swing(scene, cfg);
  const model = solo ? art.bunny(scene, cfg.ribbon, cfg.friend) : set.model;
  const toys = solo
    ? []
    : [
        art.ornament(scene, "star", 21, cfg.star),
        art.ornament(scene, "cloud", 11, cfg.star),
        art.ornament(scene, "star", 22, cfg.ribbon),
      ];
  const face = new T.Vector3();
  function pose(t, aspect, aim = 0, wave = 0, turn = 0, zoom = 1, tilt = 0) {
    cam.left = -50 * aspect;
    cam.right = 50 * aspect;
    cam.updateProjectionMatrix();
    if (solo) {
      model.root.rotation.order = "YXZ";
      model.root.rotation.set(0.08 + tilt, turn, 0);
      model.root.scale.setScalar(zoom * Math.min(30, aspect * 36));
      model.root.position.y = 1.6;
    } else {
      const phone = aspect < 1.68,
        scale = cfg.scale / 100;
      set.pivot.visible = cfg.showFriend;
      set.pivot.position.set(aspect * (phone ? 36.7 : 38.7), 51, 0);
      set.pivot.rotation.z = 0.044 * Math.sin(t * 1.56) + aim * 0.035;
      set.base.scale.setScalar((phone ? 9.6 : 11.7) * scale);
      set.base.position.y = -(phone ? 26 : 31);
      set.base.rotation.set(
        0.11,
        -0.19 + 0.125 * Math.sin(t * 1.56 + 0.5) + 0.19 * aim,
        0,
      );
      toys.forEach(({ pivot, charm }, i) => {
        pivot.visible = cfg.ornaments && (!phone || i !== 2);
        pivot.position.set(
          aspect * ((phone ? [9, 22, 32] : [41.4, 47.5, 53])[i] - 50),
          51,
          0,
        );
        pivot.scale.setScalar((phone ? 0.77 : 1) * scale);
        pivot.rotation.z = 0.128 * Math.sin(t * 1.3 + i * 2.1) + aim * 0.05;
        charm.rotation.y = 0.35 * Math.sin(t * 1.04 + i);
        charm.rotation.z = 0.13 * Math.cos(t * 1.6 + i);
      });
    }
    model.pose(t, aim, wave);
    model.root.getWorldPosition(face);
    sun.target.position.copy(face);
    sun.position.copy(face).add(new T.Vector3(-55, 90, 120));
  }
  function dispose() {
    const items = new Set();
    scene.traverse((n) => {
      if (n.material) items.add(n.material);
      if (n.geometry) items.add(n.geometry);
    });
    items.forEach((n) => n.dispose());
    sun.shadow.dispose();
  }
  return { scene, cam, pose, dispose };
}
