import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";
import { existsSync } from "node:fs";
assert.ok(existsSync("dist/index.html"), "Run pnpm build first");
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
      viewport: { width: 1200, height: 750 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    // Clips are real audio files now: record the sources and fake the ending.
    await page.addInitScript(() => {
      window.calls = [];
      HTMLMediaElement.prototype.play = function () {
        calls.push(this.src.split("/").pop());
        setTimeout(() => this.dispatchEvent(new Event("ended")), 10);
        return Promise.resolve();
      };
    });
    await page.goto(server.resolvedUrls.local[0]);
    page.setDefaultTimeout(5500);
    const ready = async () => {
      await page.waitForSelector(".loading", { state: "detached" });
      await page.waitForTimeout(180);
    };
    const shot = async (name) => {
      await ready();
      await page.screenshot({ path: "/tmp/wp-" + name + ".jpg" });
    };
    await shot("home");
    await page.mouse.move(155, 196);
    await page.waitForTimeout(500);
    assert.deepEqual(await page.evaluate(() => calls), []);
    await page.mouse.click(155, 196);
    await page.waitForTimeout(1100);
    const played = await page.evaluate(() => calls);
    assert.equal(played.length, 3);
    for (const file of played) assert.match(file, /^african-lion-en-[\w-]+\.mp3$/);
    await page.waitForSelector(
      '#world[data-status=ready][data-exhibit="african-lion"]',
    );
    await page.goBack();
    await page.waitForSelector('#world[data-status=ready][data-exhibit="map"]');
    await page.evaluate(() => (location.hash = "hippopotamus"));
    await page.waitForSelector(
      '#world[data-status=ready][data-exhibit="hippopotamus"]',
    );
    const modelReady = () => page.waitForSelector(".angles[data-mode=model]");
    const frame = () => page.locator("canvas").first().screenshot();
    await modelReady();
    await shot("hippopotamus");
    const initial = await frame();
    await page.mouse.move(780, 325);
    await page.mouse.down();
    await page.mouse.move(873, 325, { steps: 8 });
    const mid = await frame();
    assert.ok(!initial.equals(mid));
    await page.mouse.move(892, 348, { steps: 4 });
    assert.ok(!mid.equals(await frame()));
    await page.mouse.move(638, 325, { steps: 7 });
    await page.mouse.up();
    await modelReady();
    await page.waitForTimeout(520);
    assert.equal(await page.evaluate(() => calls.length), 3);
    await page.click(".autoSpin");
    await page.waitForSelector('.autoSpin[aria-pressed="true"]');
    await page.waitForTimeout(420);
    await page.click(".autoSpin");
    await page.waitForSelector('.autoSpin[aria-pressed="false"]');
    await page.click(".mode");
    await page.waitForSelector(".angles[data-mode=photo]");
    await page.click(".mode");
    await modelReady();
    await shot("front");
    await page.click("#reset");
    await modelReady();
    await page.mouse.click(780, 325);
    await page.waitForTimeout(1050);
    const hippo = await page.evaluate(() => calls.slice(3));
    assert.equal(hippo.length, 3);
    for (const file of hippo) assert.match(file, /^hippopotamus-en-[\w-]+\.mp3$/);
    await page.click(".back");
    await ready();
    await page.click(".pin:nth-child(2)");
    await shot("panda");
    await modelReady();
    assert.match(await page.innerText(".profile"), /bamboo/);
    await page.click("#lang");
    assert.match(await page.innerText(".profile"), /竹/);
    await page.waitForTimeout(1050);
    const panda = await page.evaluate(() => calls.slice(-3));
    assert.equal(panda.length, 3);
    for (const file of panda) assert.match(file, /^giant-panda-zh-[\w-]+\.mp3$/);
    await page.click(".profile .listen");
    await page.waitForTimeout(160);
    assert.match(
      await page.evaluate(() => calls[calls.length - 1]),
      /^giant-panda-zh-info-[\w-]+\.mp3$/,
    );
    await page.click(".guide");
    assert.equal(await page.locator(".grid button").count(), 76);
    const all = await page
      .locator(".grid button")
      .evaluateAll((images) => images.map((img) => img.dataset.key));
    assert.equal(new Set(all).size, 76);
    await shot("book");
    await page.fill("input", "白鲸");
    await page.click(".grid button");
    await shot("whale");
    await page.click(".back");
    await ready();
    const left = () =>
      page
        .locator(".pin")
        .first()
        .evaluate((el) => el.getBoundingClientRect().left);
    const x = await left();
    await page.mouse.move(600, 375);
    await page.mouse.wheel(0, -150);
    await page.waitForTimeout(250);
    assert.ok((await left()) < x);
    const zoomed = await left();
    await page.mouse.down();
    await page.mouse.move(670, 375, { steps: 3 });
    await page.mouse.up();
    assert.ok((await left()) > zoomed + 60);
    await page.setViewportSize({ width: 390, height: 844 });
    await shot("phone");
    assert.equal(await page.locator(".pin:visible").count(), 6);
    await page.click(".pin:nth-child(5)");
    await shot("bird");
    if (await page.locator(".profile").isVisible())
      await page.click(".profileHead button");
    await page.click(".about");
    await shot("mobileprofile");
    await page.click(".profileHead button");
    await shot("mobileclosed");
    const session = await page.context().newCDPSession(page);
    const touch = (type, ...xs) =>
      session.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: xs.map((x, id) => ({ x, y: 400, id })),
      });
    await modelReady();
    const bird = await frame();
    await touch("touchStart", 140, 240);
    await touch("touchMove", 100, 280);
    await touch("touchEnd");
    const zoomedBird = await frame();
    assert.ok(!bird.equals(zoomedBird));
    await touch("touchStart", 200);
    await touch("touchMove", 100);
    await touch("touchEnd");
    assert.ok(!zoomedBird.equals(await frame()));
    await page.click("#reset");
    await session.detach();

    await page.setViewportSize({ width: 1080, height: 720 });
    await page.waitForSelector(".profile");
    for (const key of all) {
      await page.evaluate((k) => (location.hash = k), key);
      await page.waitForSelector(
        '#world[data-status=ready][data-exhibit="' + key + '"]',
      );
      assert.ok((await page.innerText(".profile p")).length > 8);
      await modelReady();
      const detailed = [
        "african-lion",
        "oryx",
        "emperor-penguin",
        "white-rhino",
        "hippopotamus",
        "giant-panda",
        "toucan",
        "whale-shark",
        "asian-elephant",
      ].includes(key);
      if (detailed) {
        await shot(key);
        const moving = await frame();
        await page.waitForTimeout(530);
        assert.ok(!moving.equals(await frame()), key + " should animate");
        await page.click(".motion");
        await page.waitForSelector('.motion[aria-pressed="false"]');
        await shot(key + "-paused");
        const before = await frame();
        await page.waitForTimeout(250);
        assert.ok(before.equals(await frame()), key + " should stay still");
        await page.mouse.move(730, 315);
        await page.mouse.down();
        await page.mouse.move(830, 315, { steps: 4 });
        assert.ok(!before.equals(await frame()));
        await page.mouse.up();
        await page.click("#reset");
        await page.mouse.click(730, 315);
        await page.waitForTimeout(1050);
        const spoken = await page.evaluate(() => calls.slice(-3));
        assert.equal(spoken.length, 3);
        for (const file of spoken)
          assert.match(file, new RegExp(`^${key}-zh-[\\w-]+\\.mp3$`));
        await page.click("#plus");
        assert.ok(!before.equals(await frame()));
      }
      await page.click(".mode");
      await page.waitForSelector(".angles[data-mode=photo]");
      await page.click(".mode");
      await modelReady();
      if (detailed) await page.click(".motion");
      if (["gibbon", "koala", "sun-conure"].includes(key)) await shot(key);
    }
    // Simulate a missing model to keep the existing photo fallback covered.
    await page.route("**/oryx-web-*.glb", (route) => route.abort());
    await page.evaluate(() => (location.hash = "oryx"));
    await page.waitForSelector(
      '#world[data-status=ready][data-exhibit="oryx"]',
    );
    await page.waitForSelector(".angles[data-mode=unavailable]");
    assert.equal(await page.locator(".mode,.autoSpin").count(), 0);
    assert.deepEqual(errors, []);
    console.log("Map and bilingual speech checks passed");
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
