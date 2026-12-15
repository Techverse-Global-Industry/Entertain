import * as THREE from "three";
import QRCode from "qrcode";

/* Canvas-drawn textures for the 3D scenes, in the Promote palette. */

const PAPER = "#f4ead9";
const INK = "#1d1916";
const ACCENT = "#c2410c";
const DISPLAY = '"Newsreader Variable", Georgia, serif';
const SANS = '"Schibsted Grotesk Variable", "Segoe UI", sans-serif';

export async function fontsReady() {
  try {
    await Promise.all([
      document.fonts.load(`500 64px ${DISPLAY}`),
      document.fonts.load(`italic 400 40px ${DISPLAY}`),
      document.fonts.load(`600 28px ${SANS}`),
    ]);
  } catch {
    /* Fallback fonts are fine. */
  }
}

export function loadImage(url) {
  return new Promise((resolve) => {
    if (!url) return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function canvas(width, height) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  return [c, c.getContext("2d")];
}

function grain(ctx, w, h, amount = 0.05) {
  const dots = Math.round((w * h) / 90);
  for (let i = 0; i < dots; i++) {
    ctx.fillStyle = `rgba(80,50,20,${Math.random() * amount})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 1.4, 1.4);
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function cover(ctx, img, x, y, w, h) {
  const scale = Math.max(w / img.width, h / img.height);
  const sw = w / scale,
    sh = h / scale;
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) * 0.3, sw, sh, x, y, w, h);
}

function texture(c, srgb = false) {
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Ticket textures: a blank paper version and the printed one (same layout, ink added). */
export function ticketTextures({ url, name = "MC Henry", accent = ACCENT }) {
  const W = 1200,
    H = 500,
    PERF = Math.round(W * 0.72);
  const draw = (printed) => {
    const [c, ctx] = canvas(W, H);
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, W, H);
    grain(ctx, W, H, 0.06);
    // perforation + notches
    ctx.fillStyle = "rgba(29,25,22,0.28)";
    for (let y = 24; y < H - 20; y += 22) {
      ctx.beginPath();
      ctx.arc(PERF, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "destination-out";
    for (const y of [0, H]) {
      ctx.beginPath();
      ctx.arc(PERF, y, 28, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
    if (!printed) return texture(c);
    // main part
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, PERF, 16);
    ctx.fillStyle = accent;
    ctx.font = `600 26px ${SANS}`;
    ctx.fillText("Admit one", 64, 92);
    ctx.fillStyle = INK;
    ctx.font = `500 76px ${DISPLAY}`;
    ctx.fillText("Your night,", 60, 200);
    ctx.fillText("your ticket.", 60, 282);
    ctx.font = `italic 400 34px ${DISPLAY}`;
    ctx.fillStyle = "#463c35";
    ctx.fillText(`Hosted by ${name}`, 62, 352);
    ctx.font = `600 22px ${SANS}`;
    ctx.fillStyle = "#6b5f55";
    ctx.fillText("Unique QR ticket", 64, 430);
    ctx.fillText("No. 000128", PERF - 210, 430);
    // stub: a real QR code
    const qr = QRCode.create(url || window.location.origin, { errorCorrectionLevel: "M" });
    const n = qr.modules.size,
      size = 250,
      cell = size / n,
      qx = PERF + (W - PERF - size) / 2,
      qy = 70;
    ctx.fillStyle = INK;
    for (let r = 0; r < n; r++)
      for (let col = 0; col < n; col++)
        if (qr.modules.get(r, col)) ctx.fillRect(qx + col * cell, qy + r * cell, cell + 0.5, cell + 0.5);
    ctx.font = `600 22px ${SANS}`;
    ctx.fillStyle = "#463c35";
    ctx.textAlign = "center";
    ctx.fillText("Scan at the door", PERF + (W - PERF) / 2, 380);
    ctx.textAlign = "left";
    return texture(c);
  };
  return { blank: draw(false), printed: draw(true), perforation: PERF / W, aspect: W / H };
}

/** The business's app, as it would look on a phone. */
export async function phoneScreenTexture({ name = "MC Henry", tagline = "", accent = "#c5f36b", avatar }) {
  const W = 620,
    H = 1320;
  const [c, ctx] = canvas(W, H);
  ctx.fillStyle = "#121411";
  ctx.fillRect(0, 0, W, H);
  // status bar
  ctx.fillStyle = "#f1f2ee";
  ctx.font = `600 26px ${SANS}`;
  ctx.fillText("9:41", 44, 64);
  ctx.fillRect(W - 110, 46, 60, 22);
  // glow
  const g = ctx.createRadialGradient(W * 0.7, 260, 20, W * 0.7, 260, 520);
  g.addColorStop(0, accent + "55");
  g.addColorStop(1, "transparent");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // avatar
  const img = await loadImage(avatar);
  ctx.save();
  ctx.beginPath();
  ctx.arc(W / 2, 270, 96, 0, Math.PI * 2);
  ctx.clip();
  if (img) cover(ctx, img, W / 2 - 96, 174, 192, 192);
  else {
    ctx.fillStyle = accent;
    ctx.fillRect(W / 2 - 96, 174, 192, 192);
  }
  ctx.restore();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(W / 2, 270, 102, 0, Math.PI * 2);
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#f1f2ee";
  ctx.font = `700 64px ${SANS}`;
  ctx.fillText(name, W / 2, 450);
  ctx.fillStyle = accent;
  ctx.font = `500 32px ${SANS}`;
  ctx.fillText(tagline.slice(0, 26), W / 2, 500);
  // primary action
  roundRect(ctx, 70, 560, W - 140, 104, 52);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.fillStyle = "#121411";
  ctx.font = `700 34px ${SANS}`;
  ctx.fillText(`Book ${name.split(" ").slice(-1)[0]}`, W / 2, 625);
  // ticket card
  roundRect(ctx, 70, 720, W - 140, 300, 34);
  ctx.fillStyle = "#1c201b";
  ctx.fill();
  ctx.textAlign = "left";
  ctx.fillStyle = "#a1a894";
  ctx.font = `600 26px ${SANS}`;
  ctx.fillText("Your ticket", 110, 790);
  ctx.fillStyle = "#f1f2ee";
  ctx.font = `600 40px ${SANS}`;
  ctx.fillText("Admit one", 110, 850);
  roundRect(ctx, 110, 900, 250, 64, 32);
  ctx.fillStyle = accent + "33";
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.font = `700 28px ${SANS}`;
  ctx.fillText("✓  Checked in", 136, 942);
  // tab bar
  ctx.fillStyle = "#1c201b";
  ctx.fillRect(0, H - 150, W, 150);
  ctx.fillStyle = "#6f766a";
  for (let i = 0; i < 4; i++) {
    roundRect(ctx, 92 + i * 132, H - 108, 46, 46, 14);
    ctx.fillStyle = i === 0 ? accent : "#3a4036";
    ctx.fill();
  }
  return texture(c, true);
}

/** A flyer-shaped panel for the wall, drawn from an image or as an open invitation. */
export async function wallPanelTexture({ image, title, subtitle, accent = ACCENT, invitation = false }) {
  const W = 512,
    H = 640;
  const [c, ctx] = canvas(W, H);
  if (invitation) {
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, W, H);
    grain(ctx, W, H, 0.05);
    ctx.strokeStyle = "rgba(29,25,22,0.35)";
    ctx.setLineDash([14, 10]);
    ctx.lineWidth = 3;
    roundRect(ctx, 26, 26, W - 52, H - 52, 26);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(W / 2, 220, 64, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PAPER;
    ctx.font = `500 84px ${DISPLAY}`;
    ctx.textAlign = "center";
    ctx.fillText("+", W / 2, 248);
    ctx.fillStyle = INK;
    ctx.font = `500 52px ${DISPLAY}`;
    ctx.fillText(title, W / 2, 380);
    ctx.font = `italic 400 30px ${DISPLAY}`;
    ctx.fillStyle = "#6b5f55";
    ctx.fillText(subtitle, W / 2, 430);
    ctx.font = `600 22px ${SANS}`;
    ctx.fillStyle = accent;
    ctx.fillText("Claim this spot", W / 2, 540);
    return texture(c, true);
  }
  const img = await loadImage(image);
  ctx.fillStyle = "#2a241f";
  ctx.fillRect(0, 0, W, H);
  if (img) cover(ctx, img, 0, 0, W, H);
  const fade = ctx.createLinearGradient(0, H * 0.55, 0, H);
  fade.addColorStop(0, "rgba(0,0,0,0)");
  fade.addColorStop(1, "rgba(0,0,0,0.82)");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#ffffff";
  ctx.font = `600 44px ${SANS}`;
  ctx.fillText(title.slice(0, 18), 32, H - 74);
  ctx.font = `400 24px ${SANS}`;
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.fillText((subtitle || "").slice(0, 30), 32, H - 36);
  return texture(c, true);
}

/** Soft round sprite for dust and glows. */
export function softDot(color = "255,214,170") {
  const [c, ctx] = canvas(64, 64);
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, `rgba(${color},1)`);
  g.addColorStop(0.4, `rgba(${color},0.35)`);
  g.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return texture(c);
}

/** The back of a wall card: who they are, what they do, and where to go next. */
export function wallBackTexture({ title, subtitle, professions, location, accent = ACCENT, invitation = false }) {
  const W = 512,
    H = 640;
  const [c, ctx] = canvas(W, H);
  ctx.fillStyle = invitation ? accent : "#1d1916";
  ctx.fillRect(0, 0, W, H);
  grain(ctx, W, H, 0.08);
  const light = "#f6f0e6",
    soft = "rgba(246,240,230,0.72)";
  ctx.fillStyle = invitation ? light : accent;
  ctx.fillRect(40, 54, 56, 6);
  ctx.fillStyle = soft;
  ctx.font = `italic 400 30px ${DISPLAY}`;
  ctx.fillText(invitation ? "Open spot" : professions || "On Promote", 40, 120);
  ctx.fillStyle = light;
  ctx.font = `500 64px ${DISPLAY}`;
  const words = String(title).split(" ");
  let line = "",
    y = 220;
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > W - 80 && line) {
      ctx.fillText(line, 40, y);
      line = word;
      y += 70;
    } else line = next;
  }
  ctx.fillText(line, 40, y);
  ctx.font = `400 28px ${SANS}`;
  ctx.fillStyle = soft;
  const detail = invitation ? "Your website, bookings, tickets and app." : subtitle || "";
  ctx.fillText(detail.slice(0, 32), 40, y + 60);
  if (!invitation && location) {
    ctx.fillText(`Based in ${location}`.slice(0, 32), 40, y + 104);
  }
  // action pill
  roundRect(ctx, 40, H - 130, W - 80, 80, 40);
  ctx.fillStyle = invitation ? "#1d1916" : accent;
  ctx.fill();
  ctx.fillStyle = light;
  ctx.font = `700 30px ${SANS}`;
  ctx.textAlign = "center";
  ctx.fillText(invitation ? "Request a workspace  ↗" : "Visit their website  ↗", W / 2, H - 80);
  return texture(c, true);
}
