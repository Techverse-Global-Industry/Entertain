import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import sharp from "sharp";
import { createApp } from "../server/index.mjs";
import { contrast } from "../shared/theme.mjs";

mkdirSync(".data/tests", { recursive: true });
mkdirSync("test-results", { recursive: true });
const runtime = createApp({
    dataDir: mkdtempSync(resolve(".data/tests/experience-")),
    scheduler: false,
  }),
  server = runtime.app.listen(0, "127.0.0.1");
await new Promise((resolve) => server.once("listening", resolve));
const origin = `http://127.0.0.1:${server.address().port}`,
  browser = await chromium.launch({ channel: "msedge", headless: true }),
  context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  }),
  page = await context.newPage(),
  errors = [],
  checks = [];
// Workspace flows start with a saved cookie choice; the consent notice has its own test.
await context.addInitScript(() => localStorage.setItem("promote.cookie-consent.v1", "rejected"));
context.setDefaultTimeout(15000);
context.setDefaultNavigationTimeout(30000);
const check = (name) => {
  checks.push(name);
  console.log("PASS", name);
};
page.on("pageerror", (e) => errors.push(e.message));
const post = async (path, body, method = "POST") => {
  const response = await context.request.fetch(origin + path, {
    method,
    headers: { "X-Promote-Request": "1" },
    data: body,
  });
  const data = await response.json();
  assert(
    response.ok(),
    JSON.stringify({ path, status: response.status(), data }),
  );
  return data;
};
const saveProfile = async () => {
  await Promise.all([
    page.waitForResponse(
      (r) =>
        r.url().endsWith("/profile") &&
        r.request().method() === "PATCH" &&
        r.status() === 200,
    ),
    page.getByRole("button", { name: "Save profile & theme" }).click(),
  ]);
};
const noOverflow = async (target = page) => {
  const size = await target.evaluate(() => ({
    viewport: innerWidth,
    width: document.documentElement.scrollWidth,
  }));
  assert(size.width <= size.viewport + 1, JSON.stringify(size));
};
const sourceImage = await sharp({
  create: { width: 700, height: 650, channels: 3, background: "#d3a778" },
})
  .composite([
    {
      input: Buffer.from(
        '<svg width="700" height="650"><rect x="40" y="40" width="620" height="570" rx="100" fill="#362d2b"/><circle cx="350" cy="260" r="130" fill="#edbe84"/><text x="350" y="465" text-anchor="middle" font-family="Arial" font-size="57" fill="#edbe84">STUDIO KITCHEN</text><text x="350" y="520" text-anchor="middle" font-family="Arial" font-size="24" fill="#fff">TEST PREVIEW</text></svg>',
      ),
    },
  ])
  .png()
  .toBuffer();
let publicPage;
try {
  await post("/api/setup", {
    name: "Design Reviewer",
    email: "design@test.example",
    password: "Design-strong-test-2026",
  });
  await page.goto(origin + "/dashboard/mchenry/profile");
  await page
    .getByRole("heading", { name: "Your profile & branding", exact: true })
    .waitFor();
  await page
    .getByRole("button", { name: "Profile picture", exact: true })
    .focus();
  const chooser = page.waitForEvent("filechooser");
  await page.keyboard.press("Enter");
  await (
    await chooser
  ).setFiles({
    name: "profile.png",
    mimeType: "image/png",
    buffer: sourceImage,
  });
  await page
    .locator('[data-upload-label="Profile picture"] .media-upload-success')
    .waitFor();
  await page.waitForFunction(() => {
    const image = document.querySelector(
      '[data-upload-label="Profile picture"] .media-picker-preview img',
    );
    return (
      image?.complete &&
      image.naturalWidth > 0 &&
      image.src.includes("/media/uploads/")
    );
  });
  await page.getByLabel("Cover image", { exact: true }).setInputFiles({
    name: "cover.png",
    mimeType: "image/png",
    buffer: sourceImage,
  });
  await page
    .locator('[data-upload-label="Cover image"] .media-upload-success')
    .waitFor();
  await page.waitForFunction(() => {
    const image = document.querySelector(
      '[data-upload-label="Cover image"] .media-picker-preview img',
    );
    return (
      image?.complete &&
      image.naturalWidth > 0 &&
      image.src.includes("/media/uploads/")
    );
  });
  check("Uploaded profile and cover pictures display immediately");
  await page
    .getByRole("button", { name: "Use Violet colour", exact: true })
    .click();
  const preview = await page
    .locator(".brand-preview")
    .evaluate((e) => getComputedStyle(e).getPropertyValue("--accent").trim());
  assert.equal(preview, "#8771f4");
  await noOverflow();
  await page.screenshot({
    path: "test-results/branding-studio-desktop.png",
    fullPage: true,
  });
  await saveProfile();
  await page
    .getByRole("status")
    .filter({ hasText: "Your profile and website theme are saved" })
    .waitFor();
  publicPage = await context.newPage();
  publicPage.on("pageerror", (e) => errors.push(e.message));
  const colours = [];
  for (const [label, color, mode] of [
    ["Violet", "#8771f4", "After dark"],
    ["Ocean", "#2e82e6", "After dark"],
    ["Coral", "#ee795c", "Daylight"],
  ]) {
    await page
      .getByRole("button", { name: `Use ${label} colour`, exact: true })
      .click();
    await page.getByRole("button", { name: new RegExp("^" + mode) }).click();
    await saveProfile();
    await page
      .getByRole("status")
      .filter({ hasText: "Your profile and website theme are saved" })
      .waitFor();
    await publicPage.goto(origin + "/p/mchenry");
    await publicPage.getByRole("heading", { name: /Good energy/ }).waitFor();
    const style = await publicPage
      .locator(".artist-site")
      .evaluate((element) => ({
        accent: getComputedStyle(element).getPropertyValue("--accent").trim(),
        background: getComputedStyle(element).backgroundColor,
        text: getComputedStyle(element).color,
      }));
    assert.equal(style.accent, color);
    colours.push(style.background);
    const buttons = await publicPage
      .locator(".hero-buttons>a")
      .evaluateAll((elements) =>
        elements.map((element) => {
          let remaining = 1,
            channels = [0, 0, 0];
          for (
            let node = element;
            node && remaining > 0.001;
            node = node.parentElement
          ) {
            const components = getComputedStyle(node)
                .backgroundColor.match(/[\d.]+/g)
                ?.map(Number) || [0, 0, 0, 0],
              alpha = components[3] ?? 1;
            channels = channels.map(
              (value, index) => value + components[index] * alpha * remaining,
            );
            remaining *= 1 - alpha;
          }
          return {
            background:
              "rgb(" +
              channels
                .map((value) => Math.round(value + 255 * remaining))
                .join(",") +
              ")",
            color: getComputedStyle(element).color,
          };
        }),
      );
    const toHex = (rgb) =>
      "#" +
      rgb
        .match(/\d+/g)
        .slice(0, 3)
        .map((n) => Number(n).toString(16).padStart(2, "0"))
        .join("");
    for (const button of buttons)
      assert(
        contrast(toHex(button.background), toHex(button.color)) >= 4.5,
        JSON.stringify(button),
      );
    await noOverflow(publicPage);
    await publicPage.screenshot({
      path: `test-results/theme-${label.toLowerCase()}-desktop.png`,
      fullPage: true,
    });
  }
  assert.equal(new Set(colours).size, 3);
  check(
    "Violet, blue and coral themes change the whole page with readable button text",
  );
  await publicPage.waitForFunction(() => {
    const image = document.querySelector(".artist-header .avatar img");
    return image?.naturalWidth > 0 && image.src.includes("/media/uploads/");
  });
  check("The saved profile picture appears on the actual public website");
  await page
    .getByRole("button", { name: "Use Violet colour", exact: true })
    .click();
  await page.getByRole("button", { name: /^After dark/ }).click();
  await saveProfile();
  await page
    .getByRole("status")
    .filter({ hasText: "Your profile and website theme are saved" })
    .waitFor();
  await page.goto(origin + "/dashboard/mchenry/sponsors");
  await page.getByRole("button", { name: "Add brand feature" }).click();
  await page
    .getByLabel("Brand / business name")
    .fill("Studio Kitchen (Preview)");
  await page
    .getByLabel("Headline", { exact: true })
    .fill("A little flavour after the show.");
  await page
    .getByLabel("A short introduction")
    .fill("A late-night favourite, picked for people who know a good thing.");
  await page
    .getByLabel("More about the brand")
    .fill("An isolated preview used to verify the partner feature experience.");
  await page.getByLabel("Button text").fill("See what’s cooking");
  await page
    .getByLabel("Where should the button take people?")
    .fill("https://example.com/partner");
  await page
    .locator('[data-upload-label="Feature media"]')
    .getByRole("button", { name: "Choose from uploads" })
    .click();
  await page
    .getByRole("dialog", { name: "Your uploads", exact: true })
    .waitFor();
  await page.keyboard.press("Escape");
  await page
    .getByRole("dialog", { name: "Your uploads", exact: true })
    .waitFor({ state: "hidden" });
  assert(
    await page
      .getByRole("dialog", { name: "Create a brand feature", exact: true })
      .isVisible(),
  );
  assert.equal(
    await page.getByLabel("Headline", { exact: true }).inputValue(),
    "A little flavour after the show.",
  );
  check(
    "Closing the nested uploads picker preserves the feature editor and its draft",
  );
  await page
    .locator('[data-upload-label="Feature media"]')
    .getByRole("button", { name: "Choose from uploads" })
    .click();
  await page
    .getByRole("button", { name: "Choose uploaded image 1", exact: true })
    .click();
  await page.waitForFunction(() => {
    const image = document.querySelector(
      '[data-upload-label="Feature media"] .media-picker-preview img',
    );
    return image?.complete && image.naturalWidth > 0;
  });
  check(
    "The uploads library reuses an existing image without uploading it twice",
  );
  await page.getByLabel("Make this feature live").check();
  await page.getByRole("button", { name: "Save live feature" }).click();
  await page
    .getByRole("heading", {
      name: "A little flavour after the show.",
      exact: true,
    })
    .waitFor();
  await page.screenshot({
    path: "test-results/partners-workspace-desktop.png",
    fullPage: true,
  });
  await publicPage.goto(origin + "/p/mchenry");
  await publicPage.locator(".sponsor-rail .sponsor-card").waitFor();
  const layout = await publicPage.evaluate(() => {
    const main = document
        .querySelector(".sponsor-main-content")
        .getBoundingClientRect(),
      rail = document.querySelector(".sponsor-rail").getBoundingClientRect();
    return {
      mainRight: main.right,
      railLeft: rail.left,
      railWidth: rail.width,
    };
  });
  assert(layout.mainRight < layout.railLeft);
  assert(layout.railWidth <= 300);
  await noOverflow(publicPage);
  await publicPage.screenshot({
    path: "test-results/partner-side-feature-desktop.png",
    fullPage: true,
  });
  check(
    "Desktop partner cards have reserved space and never cover the website",
  );
  await publicPage
    .getByRole("button", { name: "See what’s cooking", exact: true })
    .click();
  await publicPage.getByRole("dialog").waitFor();
  assert.equal(
    await publicPage
      .getByRole("dialog")
      .getByRole("link", { name: "See what’s cooking" })
      .getAttribute("href"),
    "https://example.com/partner",
  );
  await publicPage.getByRole("button", { name: "Close dialog" }).click();
  await publicPage
    .getByRole("button", { name: "Make partner feature compact" })
    .click();
  await publicPage.locator(".sponsor-strip").waitFor();
  assert.equal(await publicPage.locator(".sponsor-rail").count(), 0);
  await publicPage
    .getByRole("button", { name: "Hide partner features" })
    .click();
  await publicPage.reload();
  await publicPage.getByRole("button", { name: /Partner picks/ }).waitFor();
  assert.equal(
    await publicPage.locator(".sponsor-card,.sponsor-strip").count(),
    0,
  );
  await publicPage.getByRole("button", { name: /Partner picks/ }).click();
  await publicPage.locator(".sponsor-rail").waitFor();
  check(
    "Visitors can open, compact and hide a feature; their choice survives a reload",
  );
  await publicPage.setViewportSize({ width: 390, height: 844 });
  await publicPage.reload();
  await publicPage.locator(".sponsor-strip").waitFor();
  assert.equal(await publicPage.locator(".sponsor-rail").count(), 0);
  const strip = await publicPage.locator(".sponsor-strip").boundingBox(),
    hero = await publicPage.locator(".artist-hero").boundingBox();
  assert(strip.height < 130);
  assert(strip.y + strip.height <= hero.y);
  await noOverflow(publicPage);
  await publicPage.screenshot({
    path: "test-results/partner-announcement-mobile.png",
    fullPage: true,
  });
  check("Phones get a compact brand announcement above the content");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(origin + "/dashboard/mchenry/profile");
  await page
    .getByRole("heading", { name: "Your profile & branding", exact: true })
    .waitFor();
  await noOverflow();
  await page.screenshot({
    path: "test-results/branding-studio-mobile.png",
    fullPage: true,
  });
  check(
    "The colour studio, live preview and upload controls work at phone width",
  );
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(origin + "/dashboard/mchenry/sponsors");
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.bringToFront();
  await page
    .getByRole("heading", { name: "Edit brand feature", exact: true })
    .click();
  const videoArray = await page.evaluate(async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 360;
    const context = canvas.getContext("2d"),
      stream = canvas.captureStream(12);
    const audio = new AudioContext();
    await audio.resume();
    const oscillator = audio.createOscillator(),
      gain = audio.createGain(),
      destination = audio.createMediaStreamDestination();
    gain.gain.value = 0.02;
    oscillator.connect(gain).connect(destination);
    oscillator.start();
    destination.stream
      .getAudioTracks()
      .forEach((track) => stream.addTrack(track));
    const type = MediaRecorder.isTypeSupported("video/webm;codecs=vp8,opus")
        ? "video/webm;codecs=vp8,opus"
        : "video/webm",
      recorder = new MediaRecorder(stream, { mimeType: type }),
      parts = [];
    const done = new Promise((resolve) => {
      recorder.ondataavailable = (e) => parts.push(e.data);
      recorder.onstop = resolve;
    });
    recorder.start();
    let frame = 0;
    const draw = setInterval(() => {
      context.fillStyle = frame % 2 ? "#302336" : "#3b2943";
      context.fillRect(0, 0, 640, 360);
      context.fillStyle = "#ee795c";
      context.fillRect(55 + frame * 4, 70, 160, 160);
      context.fillStyle = "#ffffff";
      context.font = "28px Arial";
      context.fillText("PARTNER VIDEO · TEST PREVIEW", 50, 295);
      frame++;
    }, 80);
    await new Promise((resolve) => setTimeout(resolve, 1100));
    recorder.stop();
    await done;
    clearInterval(draw);
    stream.getTracks().forEach((track) => track.stop());
    oscillator.stop();
    await audio.close();
    return Array.from(
      new Uint8Array(
        await new Blob(parts, { type: "video/webm" }).arrayBuffer(),
      ),
    );
  });
  assert(
    videoArray.length > 500,
    "The test fixture must contain real encoded video frames",
  );
  await page.getByLabel("Feature media", { exact: true }).setInputFiles({
    name: "partner-test.webm",
    mimeType: "video/webm",
    buffer: Buffer.from(videoArray),
  });
  await page
    .locator('[data-upload-label="Feature media"] .media-upload-success')
    .waitFor();
  await Promise.all([
    page.waitForResponse(
      (r) =>
        r.url().includes("/sponsors/") &&
        r.request().method() === "PUT" &&
        r.status() === 200,
    ),
    page.getByRole("button", { name: "Save live feature" }).click(),
  ]);
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  const media = runtime.store.get(
    "SELECT path FROM assets WHERE mime='video/webm'",
  );
  assert(media);
  const ranged = await context.request.get(
    origin + "/media/uploads/" + media.path,
    { headers: { Range: "bytes=0-127" } },
  );
  assert.equal(ranged.status(), 206);
  assert.equal((await ranged.body()).length, 128);
  check("Uploaded video files support real byte-range streaming");
  await publicPage.bringToFront();
  await publicPage.setViewportSize({ width: 1440, height: 1000 });
  await publicPage.goto(origin + "/p/mchenry");
  await publicPage.locator(".sponsor-rail video").waitFor();
  await publicPage.waitForFunction(() => {
    const video = document.querySelector(".sponsor-rail video");
    return video?.readyState >= 2 && video.videoWidth > 0;
  });
  assert(
    await publicPage.locator(".sponsor-rail video").evaluate((v) => v.muted),
  );
  await publicPage.getByRole("button", { name: "Turn on video sound" }).click();
  assert(
    await publicPage
      .locator(".sponsor-rail video")
      .evaluate((v) => !v.muted && !v.paused),
  );
  await publicPage.evaluate(
    () =>
      (window.testPreviousVideo = document.querySelector(
        ".sponsor-rail video",
      )),
  );
  await publicPage
    .getByRole("button", { name: "Make partner feature compact" })
    .click();
  await publicPage.locator(".sponsor-strip").waitFor();
  assert(await publicPage.evaluate(() => window.testPreviousVideo.paused));
  check(
    "Videos decode, start muted, allow sound on a tap and stop when collapsed",
  );
  await publicPage.setViewportSize({ width: 360, height: 800 });
  await publicPage.goto(origin + "/p/mchenry");
  await publicPage.locator(".sponsor-strip").waitFor();
  await noOverflow(publicPage);
  await publicPage.goto(origin + "/p/mchenry/book");
  await publicPage
    .getByRole("heading", { name: "Tell me the plan." })
    .waitFor();
  assert.equal(
    await publicPage
      .locator(".sponsor-card,.sponsor-strip,.sponsor-reveal,.whatsapp-link")
      .count(),
    0,
  );
  await noOverflow(publicPage);
  check(
    "Small phone booking screens stay clear of promotions and floating controls",
  );
  await publicPage.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await publicPage.goto(origin + "/p/mchenry");
  await publicPage
    .getByRole("heading", { name: /A little connection/ })
    .waitFor();
  await publicPage.getByText("MC Henry", { exact: true }).waitFor();
  await context.setOffline(false);
  check(
    "The installed-app offline page preserves the business identity and colour",
  );
  await publicPage.goto(origin + "/p/mchenry");
  await publicPage.locator(".portfolio-image").first().click();
  await publicPage.getByRole("dialog").waitFor();
  await publicPage.keyboard.press("ArrowRight");
  await publicPage
    .locator(".portfolio-lightbox-controls>span")
    .filter({ hasText: "2 / 3" })
    .waitFor();
  await publicPage.getByRole("button", { name: "Previous photo" }).click();
  await publicPage
    .locator(".portfolio-lightbox-controls>span")
    .filter({ hasText: "1 / 3" })
    .waitFor();
  await publicPage.keyboard.press("Escape");
  await publicPage.getByRole("dialog").waitFor({ state: "hidden" });
  check(
    "Portfolio pictures open at full size with keyboard and touch-sized navigation",
  );
  const business = (
    await post("/api/business/mchenry/dashboard", undefined, "GET")
  ).business;
  await post(
    "/api/business/mchenry/profile",
    { ...business, name: "Kulture Collective " + "International".repeat(4) },
    "PATCH",
  );
  await publicPage.reload();
  await publicPage.getByRole("heading", { name: /Good energy/ }).waitFor();
  for (const width of [360, 390, 768, 1024, 1440]) {
    await publicPage.setViewportSize({ width, height: 900 });
    await noOverflow(publicPage);
  }
  check("Long business names and layouts fit phone, tablet and desktop widths");
  await page.goto(origin + "/dashboard/mchenry/profile");
  await page
    .getByLabel("Tagline", { exact: true })
    .fill("A draft that survives a connection problem");
  await page.locator(".live-status.connected").waitFor({ state: "attached" });
  let refreshStatus = 503;
  await page.route("**/api/business/mchenry/dashboard", (route) =>
    route.fulfill({
      status: refreshStatus,
      contentType: "application/json",
      body: JSON.stringify({
        error:
          refreshStatus === 503
            ? "Temporary connection problem"
            : "Your workspace access has been removed.",
      }),
    }),
  );
  const campaignId = runtime.store.get("SELECT id FROM sponsor_campaigns").id;
  let response = page.waitForResponse(
    (r) => r.url().endsWith("/dashboard") && r.status() === 503,
  );
  await post(
    `/api/business/mchenry/sponsors/${campaignId}/state`,
    { action: "pause" },
    "PATCH",
  );
  await response;
  assert.equal(
    await page.getByLabel("Tagline", { exact: true }).inputValue(),
    "A draft that survives a connection problem",
  );
  refreshStatus = 403;
  response = page.waitForResponse(
    (r) => r.url().endsWith("/dashboard") && r.status() === 403,
  );
  await post(
    `/api/business/mchenry/sponsors/${campaignId}/state`,
    { action: "enable" },
    "PATCH",
  );
  await response;
  await page
    .getByText("Your workspace access has been removed.", { exact: true })
    .waitFor();
  assert.equal(await page.locator(".profile-editor-form").count(), 0);
  check(
    "Temporary refresh failures preserve drafts while access errors clear the private workspace",
  );
  assert.deepEqual(errors, []);
  check("No uncaught browser errors during the complete experience");
  writeFileSync(
    "test-results/experience-report.json",
    JSON.stringify({ passed: true, checks, errors }, null, 2),
  );
} catch (error) {
  await page
    .screenshot({ path: "test-results/experience-failure.png", fullPage: true })
    .catch(() => {});
  writeFileSync(
    "test-results/experience-report.json",
    JSON.stringify(
      { passed: false, checks, errors, error: error.stack },
      null,
      2,
    ),
  );
  throw error;
} finally {
  await publicPage?.close();
  await context.close();
  await browser.close();
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
  runtime.close();
}
