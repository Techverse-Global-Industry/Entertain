import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import sharp from "sharp";
import { createApp } from "../server/index.mjs";
import { parse } from "../server/core.mjs";
import { professionBlueprints } from "../shared/professions.mjs";

mkdirSync(".data/tests", { recursive: true });
mkdirSync("test-results", { recursive: true });
const runtime = createApp({
    dataDir: mkdtempSync(resolve(".data/tests/profession-browser-")),
    scheduler: false,
  }),
  server = runtime.app.listen(0, "127.0.0.1");
await new Promise((resolve) => server.once("listening", resolve));
const origin = `http://127.0.0.1:${server.address().port}`,
  browser = await chromium.launch({ channel: "msedge", headless: true }),
  context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  }),
  guestContext = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  }),
  page = await context.newPage(),
  publicPage = await guestContext.newPage(),
  errors = [],
  checks = [];
// Workspace flows start with a saved cookie choice; the consent notice has its own test.
await context.addInitScript(() => localStorage.setItem("promote.cookie-consent.v1", "rejected"));
await guestContext.addInitScript(() => localStorage.setItem("promote.cookie-consent.v1", "rejected"));
for (const target of [page, publicPage])
  target.on("pageerror", (error) => errors.push(error.message));
page.setDefaultTimeout(20000);
publicPage.setDefaultTimeout(20000);
const check = (name) => {
    checks.push(name);
    console.log("PASS", name);
  },
  noOverflow = async (target = page) => {
    const size = await target.evaluate(() => ({
      width: innerWidth,
      scroll: document.documentElement.scrollWidth,
    }));
    assert(size.scroll <= size.width + 1, JSON.stringify(size));
  },
  request = async (path, body, method = body ? "POST" : "GET") => {
    const response = await context.request.fetch(origin + path, {
        method,
        headers: { "X-Promote-Request": "1" },
        ...(body ? { data: body } : {}),
      }),
      data = await response.json();
    assert(
      response.ok(),
      `${response.status()} ${path}: ${JSON.stringify(data)}`,
    );
    return data;
  },
  future = (days) => new Date(Date.now() + days * 86400000).toISOString(),
  inputDate = (days) => future(days).slice(0, 16);
const image = await sharp(
    Buffer.from(
      '<svg width="2100" height="1800"><rect width="2100" height="1800" fill="#352844"/><circle cx="1400" cy="650" r="440" fill="#ee8967"/><path d="M0 1800L1000 700L2100 1800" fill="#a28cce"/></svg>',
    ),
  )
    .jpeg()
    .toBuffer(),
  imageFile = {
    name: "isolated-photo.jpg",
    mimeType: "image/jpeg",
    buffer: image,
  };
function waveFixture() {
  const rate = 16000,
    n = rate * 15,
    b = Buffer.alloc(44 + n * 2);
  b.write("RIFF");
  b.writeUInt32LE(b.length - 8, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++)
    b.writeInt16LE(
      Math.round(Math.sin((i / rate) * 440 * Math.PI * 2) * 1200),
      44 + i * 2,
    );
  return b;
}
const upload = async (label, file) => {
  await page.getByLabel(label, { exact: true }).setInputFiles(file);
  await page
    .locator(`[data-upload-label="${label}"] .media-upload-success`)
    .waitFor();
};
let videoFile, privatePhotoPath, privateFilmPath;
try {
  await request("/api/setup", {
    name: "Studio Test Admin",
    email: "studio-admin@test.example",
    password: "Studio-test-strong-2026",
  });
  for (const [id, role] of Object.entries(professionBlueprints)) {
    await request("/api/admin/businesses", {
      name: "Test " + role.shortName,
      slug: "studio-" + id,
      professions: [id],
      ownerEmail: id + "@test.example",
    });
    const d = await request("/api/business/studio-" + id + "/dashboard");
    await request(
      "/api/business/studio-" + id + "/profile",
      {
        ...d.business,
        bio: "An isolated test profile for checking professional tools and the client experience.",
        location: "Test city",
        published: true,
        accent: id === "dj" ? "#ee795c" : "#8771f4",
      },
      "PATCH",
    );
  }
  for (const [id, role] of Object.entries(professionBlueprints)) {
    await page.goto(origin + "/dashboard/studio-" + id + "/studio");
    await page
      .getByRole("heading", { name: "Your professional studio", exact: true })
      .waitFor();
    await page
      .locator(".profession-role-card")
      .getByRole("heading", { name: role.title, exact: true })
      .waitFor();
    assert.equal(
      await page
        .getByRole("link", { name: "Music & audio", exact: true })
        .count(),
      role.modules.includes("audio") ? 1 : 0,
    );
    assert.equal(
      await page
        .getByRole("link", { name: "Client deliveries", exact: true })
        .count(),
      role.modules.includes("deliveries") ? 1 : 0,
    );
    await noOverflow();
  }
  check(
    "All ten professions open their own fields, packages and appropriate navigation",
  );
  await page.goto(origin + "/dashboard/studio-dj/music");
  await page.getByRole("button", { name: "Add audio", exact: true }).click();
  await page.getByLabel("Audio title", { exact: true }).fill("Weekend warmup");
  await page
    .getByLabel("Collection / release", { exact: true })
    .fill("Weekend mixes");
  await page.getByLabel("Genre / style", { exact: true }).fill("Afrobeats");
  await upload("Audio file", {
    name: "weekend.wav",
    mimeType: "audio/wav",
    buffer: waveFixture(),
  });
  await upload("Audio cover picture", imageFile);
  await page.getByLabel("Publish this audio on my website").check();
  await page.getByRole("button", { name: "Save audio", exact: true }).click();
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await page
    .getByRole("heading", { name: "Weekend warmup", exact: true })
    .waitFor();
  await page.getByRole("button", { name: "Add audio", exact: true }).click();
  await page.getByLabel("Audio title", { exact: true }).fill("Live session");
  await page
    .getByLabel("Collection / release", { exact: true })
    .fill("Live sets");
  await upload("Audio file", {
    name: "live.wav",
    mimeType: "audio/wav",
    buffer: waveFixture(),
  });
  await page.getByLabel("Publish this audio on my website").check();
  await page.getByRole("button", { name: "Save audio", exact: true }).click();
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await page
    .getByRole("heading", { name: "Live session", exact: true })
    .waitFor();
  await publicPage.goto(origin + "/p/studio-dj");
  await publicPage
    .getByRole("heading", { name: "Listen to my sound.", exact: true })
    .waitFor();
  assert.equal(await publicPage.locator(".sound-track").count(), 2);
  assert(
    await publicPage
      .locator(".sound-track audio")
      .evaluateAll((list) => list.every((audio) => audio.paused)),
  );
  await publicPage
    .getByRole("button", { name: "Play Weekend warmup", exact: true })
    .click();
  await publicPage.waitForFunction(() =>
    [...document.querySelectorAll("audio")].some(
      (audio) => !audio.paused && audio.currentTime > 0,
    ),
  );
  await publicPage
    .getByRole("button", { name: "Play Live session", exact: true })
    .click();
  assert(
    await publicPage
      .locator(".sound-track audio")
      .first()
      .evaluate((audio) => audio.paused),
  );
  assert(
    await publicPage
      .locator(".sound-track audio")
      .nth(1)
      .evaluate((audio) => !audio.paused),
  );
  await publicPage
    .getByRole("button", { name: "Weekend mixes", exact: true })
    .click();
  assert.equal(await publicPage.locator(".sound-track").count(), 1);
  await publicPage
    .getByRole("button", { name: "All audio", exact: true })
    .click();
  check(
    "DJ audio uploads, covers, collection filters and real listening work; only one track plays",
  );
  await page.goto(origin + "/dashboard/studio-dj/studio");
  await page
    .getByLabel("Genres & sounds", { exact: true })
    .fill("Afrobeats\nAmapiano");
  await page
    .getByLabel("My equipment & setup", { exact: true })
    .fill("Test decks and controller.");
  await page
    .getByRole("button", { name: "Save professional profile", exact: true })
    .click();
  await page
    .getByRole("status")
    .filter({ hasText: "Your professional profile is saved" })
    .waitFor();
  await publicPage.reload();
  await publicPage
    .getByRole("heading", { name: "The sound & the setup", exact: true })
    .waitFor();
  await publicPage.getByText("Amapiano", { exact: true }).waitFor();
  for (const width of [360, 390, 768, 1440]) {
    await publicPage.setViewportSize({ width, height: 1000 });
    await noOverflow(publicPage);
  }
  await publicPage.screenshot({
    path: "test-results/dj-listening-desktop.png",
    fullPage: true,
  });
  await publicPage.setViewportSize({ width: 390, height: 844 });
  await publicPage.screenshot({
    path: "test-results/dj-listening-mobile.png",
    fullPage: true,
  });
  check(
    "The listening page and saved DJ setup follow the chosen colour on phone, tablet and desktop",
  );
  await page.goto(origin + "/dashboard/studio-mc/studio");
  await page
    .getByRole("button", { name: "Reels, albums & projects", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Add selected work", exact: true })
    .click();
  await page
    .getByLabel("Work / project title", { exact: true })
    .fill("Test hosting reel");
  await page.bringToFront();
  await page
    .getByRole("heading", { name: "Add selected work", exact: true })
    .click();
  const bytes = await page.evaluate(async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 360;
    const drawing = canvas.getContext("2d"),
      stream = canvas.captureStream(10),
      recorder = new MediaRecorder(stream, { mimeType: "video/webm" }),
      chunks = [],
      done = new Promise((resolve) => {
        recorder.ondataavailable = (event) => chunks.push(event.data);
        recorder.onstop = resolve;
      });
    recorder.start();
    let frame = 0;
    const timer = setInterval(() => {
      drawing.fillStyle = "#302336";
      drawing.fillRect(0, 0, 640, 360);
      drawing.fillStyle = "#ee795c";
      drawing.fillRect(40 + frame * 3, 60, 180, 180);
      drawing.fillStyle = "#fff";
      drawing.font = "25px Arial";
      drawing.fillText("ISOLATED PROFESSIONAL VIDEO TEST", 32, 310);
      frame++;
    }, 90);
    await new Promise((resolve) => setTimeout(resolve, 1300));
    recorder.stop();
    await done;
    clearInterval(timer);
    stream.getTracks().forEach((track) => track.stop());
    return Array.from(
      new Uint8Array(
        await new Blob(chunks, { type: "video/webm" }).arrayBuffer(),
      ),
    );
  });
  videoFile = {
    name: "test-reel.webm",
    mimeType: "video/webm",
    buffer: Buffer.from(bytes),
  };
  await upload("Main photo, reel or film", videoFile);
  await page
    .getByLabel("The story / case study", { exact: true })
    .fill("A technical test of a real hosting reel.");
  await page.getByLabel("Publish this work on my website").check();
  await page
    .getByRole("button", { name: "Save selected work", exact: true })
    .click();
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await publicPage.goto(origin + "/p/studio-mc");
  await publicPage.locator(".professional-work-media video").waitFor();
  await publicPage.waitForFunction(
    () =>
      document.querySelector(".professional-work-media video")?.videoWidth ===
      640,
  );
  check(
    "An MC publishes a real hosting reel that decodes on the branded website",
  );
  await page.goto(origin + "/dashboard/studio-creator/studio");
  await page
    .getByRole("button", { name: "Creator media kit", exact: true })
    .click();
  await page.getByRole("button", { name: "Add channel", exact: true }).click();
  await page.getByLabel("Channel 1 platform", { exact: true }).fill("YouTube");
  await page
    .getByLabel("Channel 1 followers / subscribers", { exact: true })
    .fill("12450");
  await page
    .getByLabel("Channel 1 link", { exact: true })
    .fill("https://example.com/channel");
  await page
    .getByLabel("Channel 1 audience", { exact: true })
    .fill("Test city food community");
  await page
    .getByRole("button", { name: "Save media kit", exact: true })
    .click();
  await page
    .getByRole("status")
    .filter({ hasText: "Your media kit is saved" })
    .waitFor();
  await publicPage.goto(origin + "/p/studio-creator");
  await publicPage
    .getByRole("heading", { name: "Meet my audience.", exact: true })
    .waitFor();
  await publicPage
    .getByText("Audience figures are provided by Test Creator.", {
      exact: true,
    })
    .waitFor();
  await noOverflow(publicPage);
  check(
    "Creators edit a real media kit with clearly labelled creator-provided audience figures",
  );
  await page.goto(origin + "/dashboard/studio-photographer/studio");
  await page
    .getByRole("button", { name: "Reels, albums & projects", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Add selected work", exact: true })
    .click();
  await page
    .getByLabel("Work / project title", { exact: true })
    .fill("Test photography collection");
  for (let index = 1; index <= 2; index++) {
    await page.getByRole("button", { name: "Add photo", exact: true }).click();
    await upload("Album photo " + index, {
      ...imageFile,
      name: "album-" + index + ".jpg",
    });
    await page
      .getByLabel("Photo " + index + " caption", { exact: true })
      .fill("Test image " + index);
  }
  await page.getByLabel("Publish this work on my website").check();
  await page
    .getByRole("button", { name: "Save selected work", exact: true })
    .click();
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await publicPage.goto(origin + "/p/studio-photographer");
  await publicPage
    .getByRole("button", { name: "Test photography collection", exact: true })
    .click();
  await publicPage
    .locator(".professional-work-detail .portfolio-image")
    .first()
    .click();
  assert.equal(await publicPage.getByRole("dialog").count(), 2);
  await publicPage.keyboard.press("ArrowRight");
  await publicPage
    .locator(".portfolio-lightbox-controls>span")
    .filter({ hasText: "2 / 2" })
    .waitFor();
  await publicPage.keyboard.press("Escape");
  await publicPage.keyboard.press("Escape");
  check(
    "Photographers publish albums with full-size, keyboard-accessible photo viewing",
  );
  await page.goto(origin + "/dashboard/studio-photographer/deliveries");
  await page
    .getByRole("button", { name: "Create private delivery", exact: true })
    .click();
  await page
    .getByLabel("Delivery title", { exact: true })
    .fill("Test private client photos");
  await page.getByLabel("Client name", { exact: true }).fill("Test Client");
  await page
    .getByLabel("A message for your client", { exact: true })
    .fill("Choose your favourite pictures for this isolated test.");
  await page
    .getByLabel("Upload private photos or films", { exact: true })
    .setInputFiles([
      { ...imageFile, name: "client-one.jpg" },
      { ...imageFile, name: "client-two.jpg" },
    ]);
  await page.locator(".delivery-file-picker>label").nth(1).waitFor();
  await page
    .getByRole("button", { name: "Save private delivery", exact: true })
    .click();
  await page
    .getByRole("heading", { name: "Your private delivery link", exact: true })
    .waitFor();
  privatePhotoPath = await page
    .getByRole("link", { name: "Preview client page" })
    .getAttribute("href");
  await page.getByRole("button", { name: "Close dialog" }).click();
  await publicPage.goto(privatePhotoPath);
  await publicPage
    .getByRole("heading", { name: "Test private client photos", exact: true })
    .waitFor();
  assert.equal(await publicPage.locator(".client-file-grid img").count(), 2);
  await publicPage.waitForFunction(() =>
    [...document.querySelectorAll(".client-file-grid img")].every(
      (image) => image.complete && image.naturalWidth > 0,
    ),
  );
  assert.equal(await publicPage.locator(".client-file-caption a").count(), 0);
  assert.equal(new URL(publicPage.url()).hash, "");
  await publicPage
    .getByRole("button", { name: "Select photo 1", exact: true })
    .click();
  await publicPage
    .getByRole("button", { name: "Save my selection", exact: true })
    .click();
  await publicPage
    .getByRole("status")
    .filter({ hasText: "Your selection is saved" })
    .waitFor();
  await publicPage.reload();
  await publicPage
    .getByRole("button", { name: "Unselect photo 1", exact: true })
    .waitFor();
  await publicPage
    .getByLabel("Your feedback", { exact: true })
    .fill("Please finish this selected photo.");
  await publicPage
    .getByRole("button", { name: "Send final selection", exact: true })
    .click();
  await publicPage
    .getByRole("heading", {
      name: "Your review is with Test Photographer",
      exact: true,
    })
    .waitFor();
  assert(
    await publicPage.getByLabel("Your feedback", { exact: true }).isDisabled(),
  );
  await noOverflow(publicPage);
  await publicPage.screenshot({
    path: "test-results/private-photo-selection-mobile.png",
    fullPage: true,
  });
  await page.reload();
  await page
    .getByText("Please finish this selected photo.", { exact: true })
    .waitFor();
  check(
    "Private client uploads render without a fan login, remember selections and deliver final feedback to the photographer",
  );
  await page.goto(origin + "/dashboard/studio-videographer/deliveries");
  await page
    .getByRole("button", { name: "Create private delivery", exact: true })
    .click();
  await page
    .getByLabel("Delivery title", { exact: true })
    .fill("Test private film review");
  await page
    .getByLabel("Client name", { exact: true })
    .fill("Test Film Client");
  await page
    .getByLabel("Upload private photos or films", { exact: true })
    .setInputFiles(videoFile);
  await page.locator(".delivery-file-picker>label").waitFor();
  await page
    .getByRole("button", { name: "Save private delivery", exact: true })
    .click();
  await page
    .getByRole("heading", { name: "Your private delivery link", exact: true })
    .waitFor();
  privateFilmPath = await page
    .getByRole("link", { name: "Preview client page" })
    .getAttribute("href");
  await page.getByRole("button", { name: "Close dialog" }).click();
  await publicPage.goto(privateFilmPath);
  await publicPage.waitForFunction(
    () =>
      document.querySelector(".client-file-media video")?.videoWidth === 640,
  );
  await publicPage
    .getByLabel("Your feedback", { exact: true })
    .fill("Please shorten the first shot.");
  await publicPage
    .getByRole("button", { name: "Request changes", exact: true })
    .click();
  await publicPage
    .getByRole("heading", {
      name: "Your review is with Test Videographer",
      exact: true,
    })
    .waitFor();
  await page.reload();
  await page
    .getByText("Please shorten the first shot.", { exact: true })
    .waitFor();
  await page
    .getByRole("button", { name: "Reopen review", exact: true })
    .click();
  await page
    .getByRole("status")
    .filter({ hasText: "Client review reopened" })
    .waitFor();
  await publicPage.reload();
  await publicPage
    .getByRole("button", { name: "Approve this work", exact: true })
    .click();
  await publicPage
    .getByRole("heading", {
      name: "Your review is with Test Videographer",
      exact: true,
    })
    .waitFor();
  check(
    "Videographers receive private change requests, reopen reviews and collect final film approval",
  );
  await page.goto(origin + "/dashboard/studio-guide/tours");
  await page
    .getByRole("button", { name: "Create tour departure", exact: true })
    .click();
  await page
    .getByLabel("Event title", { exact: true })
    .fill("Test city walking experience");
  await page
    .getByLabel("What’s happening?", { exact: true })
    .fill("An isolated route with a real places reservation workflow.");
  await page
    .getByLabel("Start date & time", { exact: true })
    .fill(inputDate(12));
  await page
    .getByLabel("End date & time", { exact: true })
    .fill(inputDate(12.2));
  await page.getByLabel("Venue", { exact: true }).fill("Test city");
  await page.getByLabel("Total capacity", { exact: true }).fill("3");
  await page
    .getByLabel("Meeting point", { exact: true })
    .fill("Test city gate");
  await page.getByLabel("Stop 1 name", { exact: true }).fill("Test museum");
  await page
    .getByLabel("Stop 1 description", { exact: true })
    .fill("Explore the test collection.");
  await page
    .getByLabel("Tour languages", { exact: true })
    .fill("English\nFrench");
  await page
    .getByLabel("Included in the tour", { exact: true })
    .fill("Guide\nMuseum entry");
  await page.getByLabel("Publish event and announce it to subscribers").check();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Create tour departure", exact: true })
    .click();
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await page
    .getByRole("heading", { name: "Test city walking experience", exact: true })
    .waitFor();
  await publicPage.goto(origin + "/p/studio-guide");
  await publicPage.locator(".tour-public-card").click();
  await publicPage
    .getByRole("heading", { name: "The experience.", exact: true })
    .waitFor();
  await publicPage
    .getByRole("heading", { name: "Test museum", exact: true })
    .waitFor();
  await publicPage.getByText("Museum entry", { exact: true }).waitFor();
  await publicPage
    .getByLabel("Number of tour places", { exact: true })
    .selectOption("2");
  await publicPage
    .getByLabel("Your name", { exact: true })
    .fill("Tour Test Guest");
  await publicPage
    .getByLabel("Email address", { exact: true })
    .fill("tour-guest@test.example");
  await publicPage
    .getByLabel("Phone / WhatsApp", { exact: true })
    .fill("+2348000000000");
  await noOverflow(publicPage);
  await publicPage.screenshot({
    path: "test-results/tour-itinerary-mobile.png",
    fullPage: true,
  });
  await publicPage
    .getByRole("button", { name: "Reserve my places", exact: true })
    .click();
  await publicPage
    .getByRole("heading", {
      name: "You’re on the list. Here are your tickets.",
      exact: true,
    })
    .waitFor();
  assert.equal(
    await publicPage.getByAltText(/Entry QR code for ticket/).count(),
    2,
  );
  check(
    "Guides create a full itinerary and guests reserve real tour places with QR tickets",
  );
  const event = await request("/api/business/studio-organiser/events", {
    title: "Test planning event",
    description: "An isolated planning event.",
    venue: "Test venue",
    address: "",
    startsAt: future(15),
    endsAt: future(15.2),
    capacity: 20,
    currency: "NGN",
    image: "",
    published: true,
    tiers: [{ id: "general", name: "General entry", price: 0 }],
    lineup: [{ name: "Test Performer", role: "DJ" }],
  });
  await page.goto(origin + "/dashboard/studio-organiser/plans");
  await page
    .getByRole("button", { name: "Create event plan", exact: true })
    .click();
  await page
    .getByLabel("Plan title", { exact: true })
    .fill("Test organiser checklist");
  await page
    .getByLabel("Related event (optional)", { exact: true })
    .selectOption(event.id);
  await page.getByRole("button", { name: "Add task", exact: true }).click();
  await page
    .getByLabel("Task 1", { exact: true })
    .fill("Confirm the test venue");
  await page
    .getByLabel("Task 1 responsible person", { exact: true })
    .fill("Test planner");
  await page.getByRole("button", { name: "Add moment", exact: true }).click();
  await page.getByLabel("Moment 1 time", { exact: true }).fill("18:30");
  await page.getByLabel("Moment 1", { exact: true }).fill("Doors open");
  await page
    .getByLabel("Private planning notes", { exact: true })
    .fill("Private test supplier contact.");
  await page
    .getByRole("button", { name: "Save event plan", exact: true })
    .click();
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await Promise.all([
    page.waitForResponse(
      (response) =>
        response.url().includes("/plans/") &&
        response.request().method() === "PUT" &&
        response.status() === 200,
    ),
    page.locator(".plan-card-tasks input").check(),
  ]);
  await page
    .locator(".event-plan-card .badge")
    .filter({ hasText: "1 / 1 done" })
    .waitFor();
  const plan = runtime.store.get("SELECT doc FROM event_plans");
  assert.equal(parse(plan.doc).tasks[0].status, "done");
  await page.screenshot({
    path: "test-results/organiser-plan-desktop.png",
    fullPage: true,
  });
  check(
    "Organisers save private checklists, responsibilities and run-of-show moments with working task completion",
  );
  for (const path of [
    "/dashboard/studio-dj/studio",
    "/dashboard/studio-dj/music",
    "/dashboard/studio-guide/tours",
    "/dashboard/studio-organiser/plans",
    "/dashboard/studio-photographer/deliveries",
    "/dashboard/studio-creator/studio",
  ]) {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(origin + path);
    await page.locator(".workspace-content .page-heading").waitFor();
    await noOverflow();
  }
  await page.screenshot({
    path: "test-results/professional-studio-mobile.png",
    fullPage: true,
  });
  check("Profession workspaces fit a 360px phone without horizontal overflow");
  assert.deepEqual(errors, []);
  check(
    "No uncaught browser errors across the professional and client workflows",
  );
  writeFileSync(
    "test-results/professions-browser-report.json",
    JSON.stringify({ passed: true, checks, errors }, null, 2),
  );
} catch (error) {
  await page
    .screenshot({
      path: "test-results/professions-owner-failure.png",
      fullPage: true,
    })
    .catch(() => {});
  await publicPage
    .screenshot({
      path: "test-results/professions-public-failure.png",
      fullPage: true,
    })
    .catch(() => {});
  writeFileSync(
    "test-results/professions-browser-report.json",
    JSON.stringify(
      { passed: false, checks, errors, error: error.stack },
      null,
      2,
    ),
  );
  throw error;
} finally {
  await guestContext.close();
  await context.close();
  await browser.close();
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
  runtime.close();
}
