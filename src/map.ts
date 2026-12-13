import { turntable } from "./turntable";
import gibbon from "./scenes/gibbon.webp";
import * as T from "three";
import { animals, photo, type Habitat } from "./catalog";
import atlas from "./scenes/atlas.webp";
import mobile from "./scenes/mobile.webp";
import koala from "./scenes/koala.webp";
import feeding from "./scenes/feeding.webp";
import bamboo from "./scenes/bamboo.webp";
import whale from "./scenes/whale.webp";
import land from "./scenes/land.webp";
import woods from "./scenes/woods.webp";
import sea from "./scenes/sea.webp";

import { loadAnimal } from "./model";
const closeups: Record<number, string> = { 13: koala, 17: feeding, 30: gibbon };
// Each sheet holds four habitat plates, ordered from top left to bottom right.
const backgrounds: Record<Habitat, [string, number?]> = {
  bamboo: [bamboo],
  whale: [whale],
  grass: [land, 0],
  jungle: [land, 1],
  bank: [land, 2],
  rocks: [land, 3],
  snow: [sea, 0],
  ocean: [sea, 1],
  beach: [sea, 2],
  river: [sea, 3],
  branch: [woods, 0],
  outback: [woods, 1],
  hills: [woods, 2],
  lake: [woods, 3],
};
type Placement = [id: number, x: number, feet: number, size: number];
const landscape: Placement[] = [
  [5, 146, 98, 81],
  [1, 78, 128, 62],
  [6, 124, 133, 43],
  [19, 331, 99, 58],
  [17, 266, 128, 67],
  [23, 323, 134, 37],
  [49, 466, 107, 71],
  [72, 524, 128, 38],
  [58, 554, 102, 44],
  [9, 114, 241, 74],
  [3, 78, 268, 51],
  [46, 145, 264, 37],
  [35, 249, 242, 53],
  [55, 332, 267, 65],
  [33, 285, 276, 43],
  [67, 481, 232, 87],
  [51, 514, 273, 95],
  [59, 540, 215, 39],
];
const vertical: Placement[] = [
  [5, 136, 157, 100],
  [1, 64, 186, 83],
  [6, 119, 195, 52],
  [19, 303, 149, 72],
  [17, 245, 192, 85],
  [23, 314, 191, 51],
  [49, 73, 345, 97],
  [72, 118, 375, 55],
  [58, 145, 331, 64],
  [9, 292, 330, 92],
  [3, 248, 356, 62],
  [46, 328, 361, 49],
  [35, 58, 517, 70],
  [55, 133, 548, 77],
  [33, 81, 555, 51],
  [67, 252, 504, 93],
  [51, 293, 555, 126],
  [59, 326, 488, 54],
];
const horizontalPins = [
  [100, 149],
  [299, 149],
  [498, 149],
  [104, 300],
  [296, 300],
  [493, 300],
];
const verticalPins = [
  [96, 215],
  [283, 215],
  [96, 399],
  [283, 399],
  [96, 585],
  [283, 585],
];
const suspended = [51, 52, 53, 59, 62, 63, 64, 65, 66, 67, 70, 73, 76, 50];
const perched = [32, 33, 34, 35];
type Plane = T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>;
type Subject = {
  id: number;
  body: Plane;
  alpha: Uint8ClampedArray;
  box: number[];
  shade: Plane;
};
function mask(image: HTMLImageElement) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(image, 0, 0, 128, 128);
  const alpha = ctx.getImageData(0, 0, 128, 128).data;
  let left = 128,
    top = 128,
    right = 0,
    bottom = 0;
  for (let i = 0; i < 128 * 128; i++)
    if (alpha[i * 4 + 3] > 160) {
      const x = i % 128,
        y = i >> 7;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  return { alpha, box: [left / 128, top / 128, right / 128, bottom / 128] };
}
function shadowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!,
    g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "#231806b0");
  g.addColorStop(0.48, "#21150070");
  g.addColorStop(1, "#140e0000");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}
export function mountMap(
  canvas: HTMLCanvasElement,
  pins: HTMLButtonElement[],
  word: HTMLButtonElement,
  onHover: (id: number) => void,
  onClick: (id: number) => void,
  onMode: (mode: "model" | "photo" | "unavailable") => void,
  onWalkAvailable: (available: boolean) => void,
  onPlay: (enabled: boolean) => void,
  onZoom: (zoomed: boolean) => void,
  onReady: (state: "loading" | "ready" | "error") => void,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 10000);
  camera.position.z = 5000;
  const scene = new T.Scene(),
    geometry = new T.PlaneGeometry(1, 1),
    shadow = shadowTexture();
  const loader = new T.TextureLoader();
  let panelOpen = false;
  let model: Awaited<ReturnType<typeof loadAnimal>> | undefined;
  let photoMode = false;
  const spin = turntable((yaw, pitch) => {
    if (!model) return;
    model.body.rotation.set(pitch, model.initialYaw + yaw, 0, "XYZ");
    updateShadow();
    draw();
  }, onPlay);
  let version = 0,
    current = 0,
    active = 0,
    portrait = false,
    zoom = 1,
    cx = 0,
    cy = 0,
    W = 0,
    H = 0;
  let subjects: Subject[] = [],
    ground: Plane | undefined;
  let saved = [1, 0, 0],
    savedPortrait = false;
  function plane(map: T.Texture, order: number) {
    const m = new T.Mesh(
      geometry,
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    );
    m.renderOrder = order;
    return m;
  }
  let animate = false,
    actionFrame = 0,
    elapsed = 0,
    last = 0;
  function tickMotion(now: number) {
    if (!model?.motion || photoMode || !animate) return;
    actionFrame = requestAnimationFrame(tickMotion);
    if (now - last < 1000 / 32) return;
    elapsed += Math.min(0.08, (now - last) / 1000);
    last = now;
    model.motion.update(elapsed);
    if (!spin.moving) renderer.render(scene, camera);
  }
  function setMotion(enabled: boolean) {
    animate = enabled;
    cancelAnimationFrame(actionFrame);
    if (enabled && model?.motion && !photoMode) {
      last = performance.now();
      actionFrame = requestAnimationFrame(tickMotion);
    }
  }
  function clear() {
    cancelAnimationFrame(actionFrame);
    elapsed = 0;
    if (model) {
      scene.remove(model.group);
      model.dispose();
      model = undefined;
    }
    const textures = new Set<T.Texture>();
    for (const obj of scene.children as Plane[]) {
      if (obj.material.map && obj.material.map !== shadow)
        textures.add(obj.material.map);
      obj.material.dispose();
    }
    textures.forEach((t) => t.dispose());
    scene.clear();
    subjects = [];
    ground = undefined;
  }
  function placeWord() {
    const s = subjects.find((a) => a.id === active);
    if (!s || current) return;
    const w = word.offsetWidth / 2 + 6;
    const { position, scale } = s.body;
    word.style.left =
      Math.max(
        w,
        Math.min(innerWidth - w, innerWidth / 2 + (position.x - cx) * zoom),
      ) + "px";
    word.style.top =
      Math.max(
        56,
        innerHeight / 2 +
          (-position.y - cy + (s.box[1] - 0.5) * scale.y) * zoom -
          8,
      ) + "px";
  }
  function draw() {
    const a = innerWidth / (2 * zoom),
      b = innerHeight / (2 * zoom);
    cx = T.MathUtils.clamp(cx, a, W - a);
    cy = T.MathUtils.clamp(cy, b, H - b);
    camera.position.set(cx, -cy, 500);
    Object.assign(camera, { left: -a, right: a, top: b, bottom: -b });
    camera.updateProjectionMatrix();
    const coords = portrait ? verticalPins : horizontalPins;
    pins.forEach((pin, i) => {
      pin.hidden = !!current || !ground;
      pin.style.left =
        innerWidth / 2 +
        ((coords[i][0] * W) / (portrait ? 379 : 600) - cx) * zoom +
        "px";
      pin.style.top =
        innerHeight / 2 +
        ((coords[i][1] * H) / (portrait ? 720 : 375) - cy) * zoom +
        "px";
    });
    placeWord();
    renderer.render(scene, camera);
  }
  function position() {
    const w = innerWidth,
      h = innerHeight;
    W = w;
    H = h;
    const positions = portrait ? vertical : landscape;
    if (ground) {
      ground.scale.set(w, h, 1);
      ground.position.set(w / 2, -h / 2, -2900);
      const tex = ground.material.map!;
      const index = current
        ? backgrounds[animals[current].habitat][1]
        : undefined;
      const factor = index === undefined ? 1 : 0.49;
      const image = tex.image as HTMLImageElement;
      const ratio = w / h / (image.width / image.height);
      const frame = perched.includes(current) ? 0.79 : 1;
      const rx = current ? Math.min(1, ratio) * frame : 1,
        ry = current ? Math.min(1, 1 / ratio) * frame : 1;
      tex.repeat.set(rx * factor, ry * factor);
      tex.offset.set(
        (index === undefined ? 0.5 : 0.25 + 0.5 * (index % 2)) -
          tex.repeat.x / 2,
        (index === undefined ? 0.5 : index < 2 ? 0.75 : 0.25) -
          tex.repeat.y / 2 -
          (perched.includes(current) ? 0.49 * (0.18 - 0.095 * ry) : 0),
      );
    }
    subjects.forEach(({ id, body, box, shade }, i) => {
      body.visible = !current || photoMode;
      const [l, t, r, b] = box;
      const swims = suspended.includes(id);
      let x, y, size;
      if (current) {
        const inset =
          panelOpen && w >= 961 && h >= 600 ? Math.min(w * 0.28, 338) + 42 : 0;
        const room = w - inset;
        const compact = panelOpen && w <= 960 && h >= 600;
        const controls = h < 600 ? 82 : w <= 700 ? 196 : 236;
        const floor = compact ? h * 0.55 : Math.min(h * 0.69, h - controls);
        const ceiling = h < 600 ? 126 : w <= 960 ? 132 : 88;
        const available = Math.max(90, Math.min(h * 0.53, floor - ceiling));
        size = Math.min(
          (room * 0.84) / (r - l),
          available / (b - t),
          h * (swims ? 1.08 : 0.81),
        );
        x = inset + room / 2;
        y = swims ? (ceiling + floor + (b - t) * size) / 2 : floor;
        // Foot position within each bird image, measured from its upper edge.
        const claws: Record<number, number> = {
          32: 0.84,
          33: 0.7,
          34: 0.73,
          35: 0.76,
        };
        if (perched.includes(id)) {
          const foot = claws[id];
          y = h * 0.595 + (b - foot) * size;
        }

        if ([62, 68, 69, 71, 74, 75].includes(id)) y = floor;

        if (model && !photoMode) {
          const d = model.dimensions;
          const horizontal = Math.hypot(d.x, d.z);
          const scale = Math.min(
            (room * 0.88) / horizontal,
            available / d.y,
            (h * (swims ? 1.1 : 0.92)) / horizontal,
          );
          const height = scale * d.y;
          const bottom = perched.includes(id)
            ? h * 0.595 + height * 0.21 // Toucan tail extends below the feet.
            : swims
              ? (ceiling + floor + height) / 2
              : floor;
          model.body.scale.setScalar(scale);
          model.body.position.set(x, -bottom + height / 2, 0);
          shade.position.set(x, -bottom + height * 0.025, -2000);
          shade.scale.y = height * 0.13;
          updateShadow();
          shade.visible = !swims && !perched.includes(id);
          return;
        }
      } else {
        const [, u, v, k] = positions[i];
        const sx = w / (portrait ? 379 : 600),
          sy = h / (portrait ? 720 : 375);
        x = u * sx;
        y = v * sy;
        size = k * Math.min(sx, sy * 1.07);
      }
      body.position.set(
        x - size * ((l + r) / 2 - 0.5) * Math.cos(body.rotation.y),
        -y + size * (b - 0.5),
        i + 1,
      );
      body.scale.setScalar(size);
      shade.position.set(x, -y + size * 0.035, 0);
      shade.scale.set(size * (r - l) * 1.27, size * 0.17, 1);
      shade.visible = !swims && !(current && perched.includes(id));
    });
  }
  function select(id: number) {
    if (id === active) return;
    active = id;
    onHover(id);
    canvas.style.cursor = id ? "pointer" : "grab";
    subjects.forEach((s) =>
      s.body.material.color.setScalar(s.id === id ? 1.18 : 1),
    );
    draw();
  }
  async function show(id: number, restore = true) {
    if (ground && !current && id) {
      saved = [zoom, cx / W, cy / H];
      savedPortrait = portrait;
    }
    spin.reset();
    turning = false;
    touches.clear();
    const token = ++version;
    current = id;
    portrait = innerWidth / innerHeight < 1;
    active = 0;
    onHover(0);
    onReady("loading");
    clear();
    draw();
    const bg = id
      ? backgrounds[animals[id].habitat][0]
      : portrait
        ? mobile
        : atlas;
    const ids = id ? [id] : (portrait ? vertical : landscape).map((a) => a[0]);
    const urls = [
      bg,
      ...ids.map((n) => (id ? (closeups[n] ?? photo(n, true)) : photo(n))),
    ];
    const [loaded, mesh] = await Promise.all([
      Promise.allSettled(urls.map((url) => loader.loadAsync(url))),
      id
        ? loadAnimal(animals[id].key).catch((e) => {
            console.warn(e);
            return undefined;
          })
        : undefined,
    ]);
    if (token !== version || loaded.some((r) => r.status === "rejected")) {
      mesh?.dispose();
      loaded.forEach((r) => {
        if (r.status === "fulfilled") r.value.dispose();
      });
      if (token === version) onReady("error");
      return;
    }
    const textures = loaded.map(
      (r) => (r as PromiseFulfilledResult<T.Texture>).value,
    );
    textures.forEach((t) => (t.colorSpace = T.SRGBColorSpace));
    ground = plane(textures[0], 0);
    scene.add(ground);
    model = mesh;
    photoMode = !model;
    if (model) scene.add(model.group);
    onWalkAvailable(!!model?.motion?.setWalking);
    onMode(model ? "model" : "unavailable");
    subjects = ids.map((n, i) => {
      const texture = textures[i + 1];
      const body = plane(texture, i + 2),
        shade = plane(shadow, 1);
      if (n === 30) body.material.alphaTest = 0.68;
      scene.add(shade, body);
      return { id: n, body, shade, ...mask(texture.image as HTMLImageElement) };
    });
    position();
    if (restore && !id && savedPortrait === portrait && saved[0] > 1) {
      zoom = saved[0];
      cx = W * saved[1];
      cy = H * saved[2];
      draw();
    } else reset();
    setMotion(animate);
    onReady("ready");
  }
  function updateShadow() {
    if (!model || photoMode) return;
    const { body, dimensions: d } = model;
    const yaw = body.rotation.y;
    const width = Math.hypot(d.x * Math.cos(yaw), d.z * Math.sin(yaw));
    subjects[0].shade.scale.x = width * body.scale.x * 1.18;
  }
  function togglePhoto() {
    if (!model) return;
    spin.halt();
    photoMode = !photoMode;
    model.group.visible = !photoMode;
    setMotion(animate);
    onMode(photoMode ? "photo" : "model");
    select(0);
    position();
    draw();
  }
  function toggleSpin() {
    if (!model || photoMode) return;
    select(0);
    spin.toggle();
  }
  function setPanel(open: boolean) {
    panelOpen = open;
    if (ground && current) {
      position();
      draw();
    }
  }
  function reset() {
    spin.reset();
    if (model) model.body.rotation.set(0, model.initialYaw, 0);
    position();
    zoom = 1;
    onZoom(false);
    cx = W / 2;
    cy = H / 2;
    draw();
  }
  function magnify(
    f: number,
    x = innerWidth / 2,
    y = innerHeight / 2,
    dx = 0,
    dy = 0,
  ) {
    if (current) spin.halt();
    select(0);
    const next = T.MathUtils.clamp(zoom * f, 1, 4);
    cx += (x - innerWidth / 2) * (1 / zoom - 1 / next) - dx / next;
    cy += (y - innerHeight / 2) * (1 / zoom - 1 / next) - dy / next;
    zoom = next;
    if (current) onZoom(zoom > 1);
    draw();
  }
  const ray = new T.Raycaster();
  function pick(e: PointerEvent) {
    ray.setFromCamera(
      new T.Vector2(
        (e.clientX / innerWidth) * 2 - 1,
        1 - (e.clientY / innerHeight) * 2,
      ),
      camera,
    );
    if (model && !photoMode)
      return ray.intersectObject(model.body, true).length ? current : 0;
    for (const hit of ray.intersectObjects(
      subjects
        .filter((s) => s.body.visible && s.body.material.opacity > 0.4)
        .map((s) => s.body),
    )) {
      const s = subjects.find((a) => a.body === hit.object)!;
      const { x, y } = hit.uv!;
      if (
        s.alpha[
          4 * (Math.floor(x * 128) + 128 * Math.floor((1 - y) * 128)) + 3
        ] > 45
      )
        return s.id;
    }
    return 0;
  }
  canvas.onwheel = (e) => {
    e.preventDefault();
    magnify(Math.exp(-e.deltaY * 0.0016), e.clientX, e.clientY);
  };
  const touches = new Map<number, PointerEvent>();
  let turning = false;
  let moved = false,
    start: PointerEvent;
  function gesture() {
    const [a, b] = touches.values();
    return b
      ? [(a.x + b.x) / 2, (a.y + b.y) / 2, Math.hypot(a.x - b.x, a.y - b.y)]
      : [a.x, a.y, 0];
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    touches.set(e.pointerId, e);
    moved = touches.size > 1;
    start = e;
    turning = !!model && !photoMode && touches.size === 1;
    if (model) spin.begin();
  };
  canvas.onpointermove = (e) => {
    if (!touches.has(e.pointerId)) {
      if (e.pointerType === "mouse" && !spin.moving && (!model || photoMode))
        select(pick(e));
      return;
    }
    if (!moved && Math.hypot(e.x - start.x, e.y - start.y) < 4) return;
    moved = true;
    const [x, y, d] = gesture();
    touches.set(e.pointerId, e);
    const [u, v, r] = gesture();
    if (turning) {
      if (active) select(0);
      spin.drag(u - x, v - y);
    } else magnify(d && r ? r / d : 1, x, y, u - x, v - y);
    canvas.style.cursor = "grabbing";
  };
  canvas.onpointerup = (e) => {
    touches.delete(e.pointerId);
    canvas.style.cursor = "grab";
    if (turning) spin.release();
    turning = false;
    if (!moved) onClick(pick(e));
  };
  canvas.onpointercancel = (e) => {
    touches.delete(e.pointerId);
    if (turning) spin.release();
    turning = false;
    canvas.style.cursor = "grab";
  };
  canvas.onpointerleave = (e) => {
    if (e.pointerType === "mouse" && !touches.size && e.relatedTarget !== word)
      select(0);
  };
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(innerWidth, innerHeight);
    if (!current && portrait !== innerWidth < innerHeight) {
      show(0, false);
      return;
    }
    position();
    reset();
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  W = innerWidth;
  H = innerHeight;
  window.addEventListener("resize", resize);
  return {
    show,
    setPanel,
    togglePhoto,
    toggleSpin,
    setWalking(enabled: boolean) {
      model?.motion?.setWalking?.(enabled);
    },
    setMotion,
    magnify,
    reset,
    placeWord,
    dispose() {
      ++version;
      spin.dispose();
      window.removeEventListener("resize", resize);
      canvas.onwheel =
        canvas.onpointerdown =
        canvas.onpointermove =
        canvas.onpointerup =
        canvas.onpointercancel =
        canvas.onpointerleave =
          null;
      clear();
      shadow.dispose();
      geometry.dispose();
      renderer.dispose();
    },
  };
}
