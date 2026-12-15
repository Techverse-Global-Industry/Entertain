/**
 * Decides whether this device should get the WebGL scenes.
 * The page is complete without them; 3D is an enhancement for devices that can
 * run it smoothly, on connections that aren't asking to save data.
 * `?3d=on` / `?3d=off` override the check (useful for demos and testing).
 */
export function canRun3D() {
  if (typeof window === "undefined") return false;
  const override = new URLSearchParams(window.location.search).get("3d");
  if (override === "off") return false;
  const forced = override === "on";
  if (!forced) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    if (document.documentElement.dataset.lite === "true") return false;
    if ((navigator.deviceMemory ?? 4) < 4) return false;
    if ((navigator.hardwareConcurrency ?? 4) < 4) return false;
  }
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    if (!gl) return false;
    if (!forced) {
      // Software rendering is far too slow for these scenes.
      const info = gl.getExtension("WEBGL_debug_renderer_info");
      const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
      if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer)) return false;
    }
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/** Runs a callback once the browser is idle, so 3D never competes with first paint. */
export function whenIdle(callback, timeout = 1200) {
  if ("requestIdleCallback" in window) {
    const id = window.requestIdleCallback(callback, { timeout });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(callback, 300);
  return () => window.clearTimeout(id);
}

/**
 * "high": strong laptops/desktops get every effect (mirror floor, depth of field, full bloom).
 * "mid": capable phones and tablets get the story, camera and glow with lighter settings.
 * `?quality=high|mid` overrides. The scenes also step down on their own if frames drop.
 */
export function qualityTier() {
  const override = new URLSearchParams(window.location.search).get("quality");
  if (override === "high" || override === "mid") return override;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const cores = navigator.hardwareConcurrency ?? 4,
    memory = navigator.deviceMemory ?? 8;
  if (coarse || cores < 8 || memory < 8) return "mid";
  // integrated and mobile graphics get the lighter tier; dedicated GPUs and Apple silicon get everything
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    const info = gl?.getExtension("WEBGL_debug_renderer_info");
    const gpu = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    if (/intel|iris|uhd graphics|mali|adreno|powervr|vivante/i.test(gpu)) return "mid";
  } catch {
    return "mid";
  }
  return "high";
}
