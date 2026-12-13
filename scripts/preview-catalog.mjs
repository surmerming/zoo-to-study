import { chromium } from "playwright-core";
import { preview } from "vite";
import { writeFileSync, readFileSync, existsSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";

const labels = new Map(
  [
    ...readFileSync("src/catalog.ts", "utf8").matchAll(
      /key: "([a-z-]+)",\s+en: "[^"]+",\s+zh: "([^"]+)"/g,
    ),
  ].map(([, key, zh]) => [key, zh]),
);
const keys = [...labels.keys()];
assert.equal(keys.length, 76);
const built = readdirSync("dist/assets");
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
    page.setDefaultTimeout(10000);
    await page.goto(server.resolvedUrls.local[0]);
    await page.click("#lang");
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const selected = process.argv.slice(2);
    for (const key of keys) {
      const path = "art/" + key + "-preview.jpg";
      if (
        selected.length
          ? !selected.includes(key)
          : existsSync(path) || !built.some((f) => f.startsWith(key + "-web-"))
      )
        continue;
      console.log(key);
      await page.evaluate((k) => (location.hash = k), key);
      await page.waitForSelector(
        '#world[data-status=ready][data-exhibit="' + key + '"]',
      );
      await page.waitForSelector(".angles[data-mode=model]");
      await page.waitForTimeout(220);
      const first = await page.screenshot({ type: "jpeg", quality: 90 });
      await page.waitForTimeout(240);
      assert(
        !first.equals(await page.screenshot({ type: "jpeg", quality: 90 })),
        key + " static",
      );
      await page.click(".mode");
      await page.waitForSelector(".angles[data-mode=photo]");
      await page.click(".mode");
      await page.waitForSelector(".angles[data-mode=model]");
      assert.deepEqual(errors, []);
      await page.screenshot({ path, quality: 90 });
    }
    const gallery = await browser.newPage({
      viewport: { width: 1080, height: 800 },
    });
    const tiles = keys
      .filter((k) => existsSync("art/" + k + "-preview.jpg"))
      .map(
        (k) =>
          '<a href="' +
          k +
          '-preview.jpg"><img src="' +
          k +
          '-preview.jpg" alt="' +
          k +
          '"><span>' +
          labels.get(k) +
          "</span></a>",
      );
    const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Wild Pals · 3D 展馆预览</title><style>
body{display:grid;margin:0;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));background:#10291f;gap:3px}
a{display:block;position:relative;overflow:hidden;aspect-ratio:1.44;color:white}
img{position:absolute;width:150%;left:-50%;top:-15%}
span{position:absolute;bottom:0;left:0;padding:4px 10px;background:#10291fe6;font:14px system-ui}
</style>${tiles.join("")}`;
    writeFileSync("art/index.html", html);
    await gallery.goto(new URL("../art/index.html", import.meta.url).href);
    await gallery.screenshot({ path: "art/catalog.jpg", fullPage: true });
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
