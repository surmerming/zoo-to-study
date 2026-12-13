import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";

// A changing frame alone cannot distinguish skinning from whole-model motion.
const bytes = readFileSync("src/models/african-lion-web.glb");
const end = 20 + bytes.readUInt32LE(12);
const gltf = JSON.parse(bytes.toString("utf8", 20, end));
assert.equal(gltf.skins[0].joints.length, 24);
for (const mesh of gltf.meshes) {
  const attrs = mesh.primitives[0].attributes;
  assert("JOINTS_0" in attrs && "WEIGHTS_0" in attrs);
}
for (const [name, bones] of Object.entries({
  Idle: ["Head", "Neck", "Tail7", "Chest"],
  Walk: ["Upper.Fore.L", "Upper.Fore.R", "Upper.Hind.L", "Upper.Hind.R"],
})) {
  const clip = gltf.animations.find((a) => a.name === name);
  for (const bone of bones) {
    const channel = clip.channels.find(
      (c) =>
        gltf.nodes[c.target.node].name === bone && c.target.path === "rotation",
    );
    const accessor = gltf.accessors[clip.samplers[channel.sampler].output];
    const view = gltf.bufferViews[accessor.bufferView];
    const offset =
      end + 8 + (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
    const values = new Float32Array(
      bytes.buffer,
      bytes.byteOffset + offset,
      accessor.count * 4,
    );
    assert(
      values.some((x, i) => Math.abs(x - values[i % 4]) > 0.005),
      name + " static " + bone,
    );
    for (let i = 0; i < 4; i++)
      assert(
        Math.abs(values[i] - values[values.length - 4 + i]) < 0.0001,
        name + " loop " + bone,
      );
  }
}
const server = await preview({
  preview: { host: "127.0.0.1", port: 0, open: false },
});
try {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1080, height: 720 },
    });
    page.setDefaultTimeout(7500);
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    page.on("console", (msg) => {
      if (msg.type() === "warning" || msg.type() === "error")
        console.log(msg.text().slice(0, 180));
    });
    await page.goto(server.resolvedUrls.local[0] + "#african-lion");
    await page.waitForSelector(".walk");
    await page.click("#lang");
    await page.waitForTimeout(450);
    await page.screenshot({ path: "/tmp/lion-idle.jpg" });
    await page.click(".walk");
    await page.waitForSelector('.walk[aria-pressed="true"]');
    await page.waitForTimeout(650);
    await page.screenshot({ path: "/tmp/lion-walk.jpg" });
    const canvas = page.locator("canvas").first();
    await page.click(".motion");
    await page.waitForTimeout(150);
    const still = await canvas.screenshot();
    await page.waitForTimeout(250);
    assert(still.equals(await canvas.screenshot()));
    await page.click(".motion");
    await page.waitForTimeout(350);
    assert(!still.equals(await canvas.screenshot()));
    await page.click(".mode");
    await page.waitForSelector(".angles[data-mode=photo]");
    assert.equal(await page.locator(".walk").count(), 0);
    await page.click(".mode");
    await page.waitForSelector('.walk[aria-pressed="true"]');
    await page.click(".walk");
    await page.waitForSelector('.walk[aria-pressed="false"]');
    if (process.argv.includes("--capture")) {
      mkdirSync("/tmp/lion-video", { recursive: true });
      await page.clock.install({ time: new Date("2026-12-12T12:00:00Z") });
      await page.clock.pauseAt(new Date("2026-12-12T12:00:01Z"));
      await page.clock.runFor(500);
      for (let i = 0; i < 204; i++) {
        if (i === 120) await page.locator(".walk").evaluate((el) => el.click());
        await page.clock.runFor(50);
        await page.screenshot({
          path: "/tmp/lion-video/" + String(i).padStart(3, "0") + ".jpg",
          quality: 93,
        });
      }
    }
    await page.setViewportSize({ width: 360, height: 780 });
    await page.waitForTimeout(250);
    await page.screenshot({ path: "/tmp/lion-phone.jpg" });
    const box = await page.locator(".angles").boundingBox();
    assert(box.x >= 0 && box.x + box.width <= 360);
    assert.deepEqual(errors, []);
    console.log("Lion controls passed");
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
