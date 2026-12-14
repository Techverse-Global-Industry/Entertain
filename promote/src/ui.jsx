import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Moon, Sun, Monitor, Eye, EyeOff } from "lucide-react";

/** Join class names, skipping falsy values. */
export const cx = (...parts) => parts.filter(Boolean).join(" ");

/* ------------------------------------------------------------------ */
/* Theme: light, dark or follow the device. Stored per browser.        */
/* ------------------------------------------------------------------ */
const THEME_KEY = "promote-theme";
const ThemeContext = createContext({ preference: "system", mode: "light", setPreference() {} });
const media = () => window.matchMedia("(prefers-color-scheme: dark)");
const readPreference = () => {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === "light" || saved === "dark" ? saved : "system";
  } catch {
    return "system";
  }
};

export function ThemeProvider({ children }) {
  const [preference, setPreferenceState] = useState(readPreference);
  const [systemDark, setSystemDark] = useState(() => media().matches);
  useEffect(() => {
    const query = media(),
      change = (event) => setSystemDark(event.matches);
    query.addEventListener("change", change);
    return () => query.removeEventListener("change", change);
  }, []);
  const mode = preference === "system" ? (systemDark ? "dark" : "light") : preference;
  useEffect(() => {
    document.documentElement.dataset.theme = mode;
  }, [mode]);
  const setPreference = useCallback((value) => {
    setPreferenceState(value);
    try {
      if (value === "system") localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, value);
    } catch {
      /* The choice still applies for this visit. */
    }
  }, []);
  return (
    <ThemeContext.Provider value={{ preference, mode, setPreference }}>
      {children}
    </ThemeContext.Provider>
  );
}
export const useTheme = () => useContext(ThemeContext);

const themeOptions = [
  ["light", "Light", Sun],
  ["dark", "Dark", Moon],
  ["system", "Match device", Monitor],
];

/** A three-way segmented switch. `compact` shows a single cycling button. */
export function ThemeToggle({ compact = false, className = "" }) {
  const { preference, mode, setPreference } = useTheme();
  if (compact) {
    const next = mode === "dark" ? "light" : "dark";
    const Icon = mode === "dark" ? Sun : Moon;
    return (
      <button
        type="button"
        className={cx("icon-btn", className)}
        onClick={() => setPreference(next)}
        aria-label={`Switch to ${next} appearance`}
        title={`Switch to ${next} appearance`}
      >
        <Icon size={19} className="transition-transform duration-500 ease-(--ease-spring) hover:rotate-[20deg]" />
      </button>
    );
  }
  return (
    <div
      role="radiogroup"
      aria-label="Appearance"
      className={cx("inline-flex rounded-full border border-line bg-sunken p-1", className)}
    >
      {themeOptions.map(([value, label, Icon]) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={preference === value}
          aria-label={label}
          title={label}
          onClick={() => setPreference(value)}
          className={cx(
            "grid size-8 place-items-center rounded-full text-muted transition-all duration-200",
            preference === value ? "bg-surface text-ink shadow-sm" : "hover:text-ink",
          )}
        >
          <Icon size={15} />
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Motion helpers                                                      */
/* ------------------------------------------------------------------ */
const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** True when theme-init.js switched on data-saving mode for this device. */
export const liteMode = () => typeof document !== "undefined" && document.documentElement.dataset.lite === "true";
const finePointer = () =>
  typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/**
 * Pointer-driven 3D tilt. Returns a ref for the element with `.tilt`.
 * Only active for a mouse or trackpad, and never with reduced motion.
 */
export function useTilt({ max = 8 } = {}) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || liteMode() || !finePointer()) return;
    let frame = 0;
    const move = (event) => {
      const rect = el.getBoundingClientRect(),
        x = (event.clientX - rect.left) / rect.width,
        y = (event.clientY - rect.top) / rect.height;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.classList.add("is-tilting");
        el.style.setProperty("--ry", `${(x - 0.5) * max * 2}deg`);
        el.style.setProperty("--rx", `${(0.5 - y) * max * 2}deg`);
        el.style.setProperty("--mx", `${x * 100}%`);
        el.style.setProperty("--my", `${y * 100}%`);
      });
    };
    const leave = () => {
      cancelAnimationFrame(frame);
      el.classList.remove("is-tilting");
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, [max]);
  return ref;
}

/** Wraps any element in a tilting 3D surface with a soft light glare. */
export function Tilt({ as: Tag = "div", max, className = "", glare = true, children, ...props }) {
  const ref = useTilt({ max });
  return (
    <Tag ref={ref} className={cx("tilt relative", className)} {...props}>
      {children}
      {glare && <span className="tilt-glare" aria-hidden="true" />}
    </Tag>
  );
}

/** Fades content up the first time it scrolls into view. */
export function Reveal({ as: Tag = "div", index = 0, className = "", style, children, ...props }) {
  const ref = useRef(null),
    [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersReducedMotion() || !("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <Tag
      ref={ref}
      className={cx("reveal", visible && "is-visible", className)}
      style={{ "--i": index, ...style }}
      {...props}
    >
      {children}
    </Tag>
  );
}

/** Counts up to a number once, keeping any non-numeric value as-is. */
export function CountUp({ value, duration = 900 }) {
  const numeric = typeof value === "number" || /^\d+$/.test(String(value ?? ""));
  const target = numeric ? Number(value) : 0;
  const [shown, setShown] = useState(numeric && !prefersReducedMotion() ? 0 : value);
  useEffect(() => {
    if (!numeric || prefersReducedMotion() || target === 0) {
      setShown(value ?? 0);
      return;
    }
    let frame,
      start;
    const step = (time) => {
      start ??= time;
      const t = Math.min(1, (time - start) / duration),
        eased = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(target * eased));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, target, numeric, duration]);
  return <>{shown}</>;
}

/** Lets keyboard users jump past navigation to the page's main content. */
export function SkipLink() {
  const skip = (event) => {
    const target = document.getElementById("main") || document.querySelector("main, h1");
    if (!target) return;
    event.preventDefault();
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: false });
    target.scrollIntoView({ block: "start" });
  };
  return (
    <a
      href="#main"
      onClick={skip}
      className="sr-only rounded-sm bg-ink px-4 py-3 text-sm font-semibold text-paper shadow-lg focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[300]"
    >
      Skip to content
    </a>
  );
}

/** A password field with a show/hide toggle, so people can check what they typed. */
export function PasswordInput({ className = "", ...props }) {
  const [show, setShow] = useState(false);
  return (
    <span className="relative block">
      <input {...props} type={show ? "text" : "password"} className={cx("pr-12", className)} />
      <button
        type="button"
        className="icon-btn absolute top-1/2 right-1 size-9 -translate-y-1/2"
        aria-label={show ? "Hide what you typed" : "Show what you typed"}
        title={show ? "Hide what you typed" : "Show what you typed"}
        aria-pressed={show}
        onClick={() => setShow((value) => !value)}
      >
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </span>
  );
}
PasswordInput.isFormControl = true;

/** Warns before the tab is closed or reloaded while there are unsaved changes. */
export function useUnsavedChanges(dirty) {
  useEffect(() => {
    if (!dirty) return;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
}

/** In-page section links that highlight the section currently in view. */
export function SectionNav({ label, sections, className = "" }) {
  const [active, setActive] = useState(sections[0]?.[0]);
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-140px 0px -55% 0px" },
    );
    sections.forEach(([id]) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [sections]);
  return (
    <nav
      aria-label={label}
      className={cx(
        "sticky top-16 z-20 mb-5 flex gap-1 overflow-x-auto rounded-full border border-line bg-surface p-1.5 shadow-sm [scrollbar-width:none]",
        className,
      )}
    >
      {sections.map(([id, text]) => (
        <a
          key={id}
          href={`#${id}`}
          aria-current={active === id ? "location" : undefined}
          onClick={() => setActive(id)}
          className={cx(
            "inline-flex min-h-9 shrink-0 items-center rounded-full px-3.5 text-[13px] font-semibold transition-colors",
            active === id ? "bg-ink text-paper" : "text-ink-2 hover:bg-raised hover:text-ink",
          )}
        >
          {text}
        </a>
      ))}
    </nav>
  );
}
