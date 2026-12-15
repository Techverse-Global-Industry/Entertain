import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Sparkles,
  MapPin,
  CalendarDays,
  CalendarCheck2,
  Mic,
  Compass,
  Camera,
  Disc3,
  Megaphone,
  Music2,
  Smile,
  Aperture,
  Video,
  ShieldCheck,
  Bell,
  Search,
  Menu,
  X,
  Smartphone,
  Globe2,
  Ticket,
  QrCode,
  Check,
  Wallet,
} from "lucide-react";
import {
  useRemote,
  useSession,
  useCookieConsent,
  Brand,
  Empty,
  Loading,
  ErrorState,
  TenantIdentity,
  initials,
} from "./lib";
import { cx, Reveal, ThemeToggle, Tilt, useTheme } from "./ui";
import { canRun3D, qualityTier, whenIdle } from "./three/capability.js";

export const icons = {
  Mic,
  Compass,
  Camera,
  Disc3,
  Megaphone,
  Music2,
  Smile,
  Aperture,
  Video,
  Sparkles,
};

const accountAvatarColors = ["#f5b38a", "#9ed8c8", "#f4c27a", "#c9c2f2", "#f29e9e", "#9fc4f2", "#e9c5a5"];
const accountAvatarColor = (id) => {
  let hash = 0;
  for (const character of id || "public-account") hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  return accountAvatarColors[hash % accountAvatarColors.length];
};

export function PublicAccountIdentity({ user }) {
  return (
    <div className="public-account inline-flex items-center gap-2.5" aria-label="Signed-in account">
      <span
        className="public-account-avatar grid size-9 place-items-center rounded-full text-[13px] font-bold text-[#1d1916]"
        style={{ backgroundColor: accountAvatarColor(user.id) }}
        aria-hidden="true"
      >
        {initials(user.name)}
      </span>
      <span className="public-account-name max-w-40 truncate text-sm font-semibold">{user.name}</span>
    </div>
  );
}

export const workspaceRequestPathFor = (session) =>
  !session.user ? "/login?return=%2Fworkspaces" : session.user.role === "admin" ? "/admin/businesses?create=1" : "/workspaces";

const navLink =
  "rounded-full px-3.5 py-2 text-sm font-medium text-ink-2 transition-colors hover:bg-raised hover:text-ink max-lg:w-full max-lg:rounded-sm max-lg:px-4 max-lg:py-3 max-lg:text-base";

export function PublicNav() {
  const session = useSession(),
    [menu, setMenu] = useState(false);
  const publicAccount = session.user && session.user.role !== "admin" && !session.memberships.length;
  const requestPath = workspaceRequestPathFor(session);
  const close = () => setMenu(false);
  return (
    <header data-site-header className="sticky top-0 z-50 border-b border-line/70 bg-paper">
      <div className="relative mx-auto flex min-h-[72px] w-[min(1240px,calc(100%-40px))] flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
        <Brand />
        <nav
          aria-label="Main navigation"
          className={cx(
            "flex items-center gap-1",
            "max-lg:absolute max-lg:inset-x-0 max-lg:top-full max-lg:flex-col max-lg:items-stretch max-lg:gap-1 max-lg:border-b max-lg:border-line max-lg:bg-paper max-lg:p-4 max-lg:shadow-lg",
            !menu && "max-lg:hidden",
          )}
        >
          <a className={navLink} href="/#how-it-works" onClick={close}>
            How it works
          </a>
          {session.bootstrap?.directoryEnabled && (
            <Link className={navLink} to="/discover" onClick={close}>
              Discover talent
            </Link>
          )}
          <a className={navLink} href="/#built-for-you" onClick={close}>
            Made for you
          </a>
          {!session.user && (
            <div className="mt-2 grid gap-2 border-t border-line pt-4 lg:hidden">
              <Link className="btn btn-outline" to={session.bootstrap?.setupRequired ? "/setup" : "/login"} onClick={close}>
                {session.bootstrap?.setupRequired ? "Set up Techverse" : "Sign in"}
              </Link>
              <Link className="btn btn-dark" to={requestPath} onClick={close}>
                Request a workspace <ArrowUpRight />
              </Link>
            </div>
          )}
        </nav>
        <div className="flex items-center gap-1.5 sm:gap-3 lg:order-last">
          <ThemeToggle compact />
          {session.user && !publicAccount && (
            <Link className="btn btn-dark max-xs:min-h-9 max-xs:px-3 max-xs:text-[13px]" to={session.user.role === "admin" ? "/admin" : "/workspaces"}>
              My workspace <ArrowUpRight />
            </Link>
          )}
          {!session.user && (
            <>
              <Link
                className="rounded-full px-3 py-2 text-sm font-semibold text-ink-2 hover:text-ink max-lg:hidden"
                to={session.bootstrap?.setupRequired ? "/setup" : "/login"}
              >
                {session.bootstrap?.setupRequired ? "Set up Techverse" : "Sign in"}
              </Link>
              <Link className="btn btn-dark max-lg:hidden" to={requestPath}>
                Request a workspace <ArrowUpRight />
              </Link>
            </>
          )}
          <button
            className="icon-btn lg:hidden"
            aria-label={menu ? "Close navigation" : "Open navigation"}
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
        {publicAccount && (
          <div className="flex items-center gap-3 max-lg:order-last max-lg:w-full max-lg:justify-between max-lg:border-t max-lg:border-line max-lg:pt-2 lg:order-1 lg:ml-auto">
            <PublicAccountIdentity user={session.user} />
            <Link className="btn btn-dark max-lg:min-h-9 max-lg:px-3.5 max-lg:text-[13px]" to={requestPath} onClick={close}>
              Request a workspace <ArrowUpRight />
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}

export function SiteFooter() {
  const { bootstrap, user, memberships = [] } = useSession(),
    { openCookieSettings } = useCookieConsent();
  const hasWorkspace = user && (user.role === "admin" || memberships.length > 0);
  const link = "inline-flex min-h-8 items-center text-sm text-ink-2 transition-colors hover:text-brand pointer-coarse:min-h-11";
  return (
    <footer className="border-t border-line bg-paper">
      <div className="mx-auto grid w-[min(1240px,calc(100%-40px))] gap-10 py-14 md:grid-cols-[1.2fr_2fr]">
        <div className="space-y-4">
          <Brand small />
          <p className="max-w-[34ch] text-[15px] text-muted">
            Websites, bookings, tickets and a home-screen app for independent talent.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          <nav aria-label="Public links" className="flex flex-col items-start gap-1">
            <span className="text-xs font-semibold text-muted">Promote</span>
            <Link className={link} to="/">
              Home
            </Link>
            <Link className={link} to="/#how-it-works">
              How it works
            </Link>
            {bootstrap?.directoryEnabled && (
              <Link className={link} to="/discover">
                Discover talent
              </Link>
            )}
            <Link className={link} to="/#built-for-you">
              Made for you
            </Link>
          </nav>
          <div className="flex flex-col items-start gap-1">
            <span className="text-xs font-semibold text-muted">Your account</span>
            {hasWorkspace ? (
              <Link className={link} to={user.role === "admin" ? "/admin" : "/workspaces"}>
                My workspace
              </Link>
            ) : (
              !user && (
                <Link className={link} to="/login">
                  Sign in
                </Link>
              )
            )}
            <Link className={link} to={workspaceRequestPathFor({ user })}>
              Request a workspace
            </Link>
          </div>
          <div className="flex flex-col gap-3">
            <span className="text-xs font-semibold text-muted">Appearance</span>
            <ThemeToggle className="self-start" />
          </div>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex w-[min(1240px,calc(100%-40px))] flex-wrap items-center justify-between gap-3 py-5 text-[13px] text-muted">
          <span>© {new Date().getFullYear()} Techverse Global</span>
          <button type="button" onClick={openCookieSettings} className="inline-flex min-h-10 items-center underline-offset-4 hover:text-ink hover:underline">
            Cookie settings
          </button>
        </div>
      </div>
    </footer>
  );
}

/* ------------------------------------------------------------------ */
/* Hero stage: a layered, pointer-tilting 3D composition.              */
/* ------------------------------------------------------------------ */
function HeroStage() {
  return (
    <div className="relative mx-auto w-full max-w-[540px] [perspective:1400px] max-lg:max-w-[460px]">
      {/* warm stage light */}
      <div
        aria-hidden="true"
        className="absolute -inset-[12%] -z-10 rounded-full opacity-70 blur-3xl"
        style={{
          background:
            "radial-gradient(closest-side, color-mix(in srgb, var(--accent) 34%, transparent), transparent 70%), radial-gradient(closest-side at 80% 20%, color-mix(in srgb, var(--secondary) 22%, transparent), transparent 70%)",
        }}
      />
      <div className="scroll-stage">
      <div className="enter-stage">
        <Tilt max={9} className="rounded-[32px]" glare={false}>
          {/* Back layer: a warm light that sits behind the poster in 3D space */}
          <div
            aria-hidden="true"
            className="depth-back pointer-events-none absolute -inset-8 -z-10 rounded-[48px] opacity-70 blur-2xl"
            style={{ background: "radial-gradient(60% 60% at 30% 70%, color-mix(in srgb, var(--accent) 55%, transparent), transparent), radial-gradient(50% 50% at 80% 20%, color-mix(in srgb, var(--secondary) 35%, transparent), transparent)" }}
          />
          {/* Poster */}
          <div className="relative overflow-hidden rounded-[32px] border border-white/10 bg-inverse shadow-xl">
            <img
              src="/media/henry-soiree.jpeg"
              alt="MC Henry, event host and nightlife personality"
              className="aspect-[4/5] w-full object-cover object-[50%_42%]"
              fetchpriority="high"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
            <span className="tilt-glare" aria-hidden="true" />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6 text-white sm:p-7">
              <div>
                <span className="mb-2 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-md">
                  <span className="size-1.5 rounded-full bg-accent-bright" /> Meet your next host
                </span>
                <p className="font-display text-[clamp(2rem,1.5rem+2vw,2.75rem)] leading-none font-[520] tracking-[-0.03em]">
                  MC Henry
                </p>
                <p className="mt-1.5 text-sm text-white/75">Fine Boy Wey Mumu</p>
              </div>
              <Link to="/p/mchenry" className="circle-link shrink-0" aria-label="Explore MC Henry’s website">
                <ArrowUpRight size={24} />
              </Link>
            </div>
          </div>

          {/* App tile */}
          <div className="depth-2 scroll-drift absolute -top-5 right-3 origin-top-right max-sm:scale-[0.82] sm:-right-10">
            <div className="float-slow flex items-center gap-3 rounded-2xl border border-line bg-surface p-3 pr-4 shadow-lg">
              <span className="grid size-11 place-items-center rounded-[12px] bg-[#c5f36b] text-sm font-extrabold text-[#17231d] shadow-[inset_0_-3px_0_rgb(0_0_0/0.12)]">
                MH
              </span>
              <span className="leading-tight">
                <strong className="block text-sm text-ink">MC Henry</strong>
                <span className="text-xs text-muted">His brand. His own app.</span>
              </span>
              <Smartphone size={18} className="ml-1 text-muted" />
            </div>
          </div>

          {/* Booking confirmation */}
          <div className="depth-1 scroll-drift absolute top-[30%] -left-14 max-sm:hidden" style={{ "--drift-from": "20px", "--drift-to": "-70px" }}>
            <div className="float-slower w-[232px] rounded-2xl border border-line bg-surface p-4 shadow-lg">
              <div className="mb-3 flex items-center justify-between">
                <span className="grid size-9 place-items-center rounded-full bg-brand-soft text-brand">
                  <CalendarCheck2 size={18} />
                </span>
                <span className="badge confirmed">Confirmed</span>
              </div>
              <strong className="block font-display text-[17px] leading-snug font-[520] text-ink">
                From “are you free?”
              </strong>
              <span className="text-[13px] text-muted">to “see you there.”</span>
            </div>
          </div>

          {/* Ticket stub */}
          <div style={{ "--drift-from": "60px", "--drift-to": "-110px" }} className="depth-3 scroll-drift absolute -bottom-9 right-3 origin-bottom-right max-sm:scale-[0.8] sm:-right-6">
            <div
              className="flex w-[250px] items-stretch overflow-hidden rounded-2xl bg-accent text-on-accent shadow-xl"
              style={{
                mask: "radial-gradient(circle 9px at 70% 0, transparent 98%, #000) top/100% 51% no-repeat, radial-gradient(circle 9px at 70% 100%, transparent 98%, #000) bottom/100% 51% no-repeat",
              }}
            >
              <div className="flex-1 p-4">
                <span className="flex items-center gap-1.5 text-xs font-semibold">
                  <Ticket size={13} /> Admit one
                </span>
                <strong className="mt-1 block font-display text-lg leading-tight font-[540]">Your next event</strong>
                <span className="mt-1 flex items-center gap-1 text-xs">
                  <Check size={13} /> Checked in at the door
                </span>
              </div>
              <div className="grid w-[30%] place-items-center border-l-2 border-dashed border-current/30">
                <QrCode size={38} strokeWidth={1.6} />
              </div>
            </div>
          </div>
        </Tilt>
      </div>
      </div>
    </div>
  );
}

const highlights = [
  [Globe2, "Your website & app"],
  [Wallet, "Bookings & payments"],
  [Ticket, "QR event tickets"],
];

const professionsStrip = [
  [Mic, "MCs & hosts"],
  [Disc3, "DJs"],
  [Megaphone, "Promoters"],
  [CalendarDays, "Event organisers"],
  [Compass, "Tour guides"],
  [Camera, "Creators"],
  [Music2, "Musicians"],
  [Aperture, "Photographers"],
];

const steps = [
  {
    icon: Globe2,
    title: "Make it your own.",
    body: "Add your story, services and photos. Get your own website address and a home-screen app with your name on it.",
  },
  {
    icon: CalendarDays,
    title: "Make it happen.",
    body: "Take booking requests, confirm availability and review payment screenshots. Run free or paid events with QR tickets.",
  },
  {
    icon: Bell,
    title: "Keep your people close.",
    body: "Share event updates, send reminders and invite your team. Stay in control from one clear workspace.",
  },
];

function TalentCard({ business: b, professionNames, index }) {
  return (
    <Reveal index={index} className="[perspective:1200px]">
      <Tilt as={Link} to={`/p/${b.slug}`} max={5} className="group block overflow-hidden rounded-xl border border-line bg-surface shadow-sm transition-shadow duration-500 hover:shadow-xl">
        <div className="relative aspect-[4/3] overflow-hidden bg-raised">
          {b.cover ? (
            <img src={b.cover} alt={b.name} className="size-full object-cover transition-transform duration-700 ease-(--ease-out) group-hover:scale-[1.04]" />
          ) : (
            <div className="grid size-full place-items-center font-display text-6xl text-[#1d1916]" style={{ background: b.accent }}>
              {initials(b.name)}
            </div>
          )}
          {professionNames && (
            <span className="absolute bottom-3 left-3 rounded-full bg-surface px-3 py-1 text-xs font-semibold text-ink shadow-sm">
              {professionNames}
            </span>
          )}
          <span className="absolute top-3 right-3 grid size-10 place-items-center rounded-full bg-surface text-ink shadow-sm transition-all duration-500 ease-(--ease-spring) group-hover:rotate-45 group-hover:bg-accent group-hover:text-on-accent">
            <ArrowUpRight size={19} />
          </span>
        </div>
        <div className="p-5">
          <h3 className="flex items-center gap-2 font-display text-2xl font-[500] text-ink">
            {b.name}
            {b.verified && <ShieldCheck size={18} className="text-brand" aria-label="Verified" />}
          </h3>
          <p className="mt-1 line-clamp-2 text-[15px] text-muted">{b.tagline || "Independent talent. Unforgettable experiences."}</p>
          <span className="mt-3 flex items-center gap-1.5 text-[13px] text-ink-2">
            <MapPin size={14} className="text-brand" />
            {b.location || "Available for enquiries"}
          </span>
        </div>
      </Tilt>
    </Reveal>
  );
}

const shell = "mx-auto w-[min(1240px,calc(100%-40px))]";

const storySteps = [
  ["It starts with your flyer.", "Your look, your story and your work, on a website with your name on it."],
  ["Bookings fold right in.", "People request a date. You confirm availability and send the price. No back-and-forth."],
  ["Tickets print themselves.", "Free or paid events with unique QR tickets, checked in at the door. Scan this one: it’s real."],
  ["And it all lives in your app.", "Your people keep you on their home screen, with updates when something’s happening."],
];

function HeroCopy({ requestPath }) {
  return (
    <>
      <p className="enter font-display text-xl text-brand italic" style={{ "--i": 0 }}>
        For hosts, DJs, guides and everyone who makes the night.
      </p>
      <h1
        className="enter mt-5 font-display text-[clamp(3rem,1.5rem+4.4vw,5.5rem)] leading-[0.95] font-[440] tracking-[-0.045em] text-ink"
        style={{ "--i": 1 }}
      >
        Your talent.
        <br />
        Your people.
        <br />
        Your own stage.
      </h1>
      <p className="enter mt-7 max-w-[46ch] text-lg leading-relaxed text-ink-2" style={{ "--i": 2 }}>
        Turn what you do into a place people come back to. Your website, bookings, events and app. All yours.
      </p>
      <div className="enter mt-9 flex flex-wrap gap-3" style={{ "--i": 3 }}>
        <Link to={requestPath} className="btn btn-primary btn-lg">
          Request a workspace <ArrowUpRight />
        </Link>
        <a href="#discover" className="btn btn-outline btn-lg">
          Meet the talent <ArrowRight />
        </a>
      </div>
      <ul className="enter mt-10 flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-ink-2" style={{ "--i": 4 }}>
        {highlights.map(([Icon, label]) => (
          <li key={label} className="flex items-center gap-2">
            <span className="grid size-7 place-items-center rounded-full bg-brand-soft text-brand">
              <Icon size={14} />
            </span>
            {label}
          </li>
        ))}
      </ul>
    </>
  );
}

/**
 * The hero. Every visitor gets the readable page and the CSS stage first;
 * capable devices then load the WebGL story ("the lights go down") in the background
 * and it takes over once its first frame is ready.
 */
function useWide() {
  const query = "(min-width: 1024px)";
  const [wide, setWide] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query),
      change = (e) => setWide(e.matches);
    m.addEventListener("change", change);
    return () => m.removeEventListener("change", change);
  }, []);
  return wide;
}

function StorySteps({ stepsRef, requestPath, className }) {
  return (
    <ol ref={stepsRef} className={className} aria-label="How Promote works">
      {storySteps.map(([title, body], i) => (
        <li key={title} className="absolute inset-x-0 top-0 opacity-0">
          <span className="font-display text-xl text-accent-bright italic">
            {i + 1} of {storySteps.length}
          </span>
          <h2 className="mt-3 font-display text-[clamp(2rem,1.4rem+3vw,4rem)] leading-[1] font-[440] tracking-[-0.035em] text-on-inverse">
            {title}
          </h2>
          <p className="mt-4 max-w-[40ch] text-base leading-relaxed text-on-inverse-muted lg:mt-5 lg:text-lg">{body}</p>
          {i === storySteps.length - 1 && (
            <Link to={requestPath} className="btn btn-primary btn-lg mt-6 lg:mt-8">
              Request a workspace <ArrowUpRight />
            </Link>
          )}
        </li>
      ))}
    </ol>
  );
}

function HeroStory({ requestPath, featured }) {
  const wide = useWide(),
    { mode } = useTheme();
  const [enabled, setEnabled] = useState(false),
    [ready, setReady] = useState(false);
  const pinRef = useRef(null),
    hostRef = useRef(null),
    darkRef = useRef(null),
    introRef = useRef(null),
    scrimRef = useRef(null),
    stepsRef = useRef(null);
  useEffect(() => (canRun3D() ? whenIdle(() => setEnabled(true)) : undefined), []);
  useEffect(() => {
    if (!enabled) return;
    let dispose,
      cancelled = false;
    import("./three/hero-scene.js")
      .then(async ({ createHeroScene }) => {
        if (cancelled || !hostRef.current) return;
        dispose = await createHeroScene(hostRef.current, {
          section: pinRef.current,
          business: featured,
          tier: qualityTier(),
          wide,
          paper: getComputedStyle(document.documentElement).getPropertyValue("--paper").trim() || "#f6f0e6",
          headerOffset: document.querySelector("[data-site-header]")?.offsetHeight || 72,
          onReady: () => !cancelled && setReady(true),
          extendTimeline: (tl) => {
            if (wide) {
              tl.to(darkRef.current, { opacity: 1, duration: 1.2, ease: "power1.inOut" }, 1);
              tl.to(scrimRef.current, { opacity: 1, duration: 1, ease: "power1.inOut" }, 1.2);
              tl.to(introRef.current, { opacity: 0, y: -48, duration: 0.65, ease: "power2.in" }, 0.85);
              tl.set(introRef.current, { pointerEvents: "none" }, 1.5);
            }
            const steps = [...(stepsRef.current?.children || [])];
            const at = [
              [1.6, 2.6],
              [2.75, 4.75],
              [4.9, 6.9],
              [7.05, null],
            ];
            steps.forEach((step, i) => {
              tl.fromTo(step, { opacity: 0, y: 36 }, { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }, at[i][0]);
              if (at[i][1] !== null) tl.to(step, { opacity: 0, y: -36, duration: 0.4, ease: "power2.in" }, at[i][1]);
            });
          },
        });
        if (cancelled) dispose?.();
      })
      .catch((error) => {
        console.error("[promote] 3D hero could not start", error);
        setEnabled(false);
      });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [enabled, featured, wide, mode]);
  if (enabled && !wide)
    // Phones: the hero stays as it is; the story is its own full-screen stage right after it.
    return (
      <>
        <main id="main" className={cx(shell, "grid gap-16 pt-10 pb-20 outline-none max-lg:overflow-x-clip sm:pt-14")}>
          <div>
            <HeroCopy requestPath={requestPath} />
          </div>
          <HeroStage />
        </main>
        <div>
          <section
            ref={pinRef}
            aria-label="How Promote works"
            className="relative isolate h-[calc(100svh-72px)] overflow-hidden bg-[#0c0a08] [background-image:var(--grain)]"
          >
            <div ref={hostRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-0" />
            <StorySteps stepsRef={stepsRef} requestPath={requestPath} className={cx(shell, "relative z-10 block h-[46%] pt-8")} />
          </section>
        </div>
      </>
    );
  return (
    <div>
      <section
        ref={pinRef}
        className={cx("relative isolate", enabled && "flex min-h-[calc(100svh-72px)] items-center overflow-hidden")}
      >
        {enabled && (
          <>
            <div
              ref={darkRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-10 bg-[#0c0a08] opacity-0 [background-image:var(--grain)]"
            />
            <div ref={hostRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-0" />
            {/* keeps the captions readable whatever moves behind them */}
            <div
              ref={scrimRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 z-[1] w-[58%] bg-gradient-to-r from-[#070605] via-[#070605]/75 to-transparent opacity-0"
            />
          </>
        )}
        <main
          id="main"
          className={cx(
            shell,
            "relative z-10 grid items-center gap-x-12 gap-y-16 pt-10 pb-24 outline-none max-lg:overflow-x-clip sm:pt-14 lg:grid-cols-[1.05fr_1fr] lg:pt-20 lg:pb-32",
          )}
        >
          <div className="relative">
            <div ref={introRef}>
              <HeroCopy requestPath={requestPath} />
            </div>
            {enabled && (
              <StorySteps
                stepsRef={stepsRef}
                requestPath={requestPath}
                className="absolute inset-x-0 top-1/2 h-[24rem] -translate-y-1/2"
              />
            )}
          </div>
          <div className={cx("transition-opacity duration-700", ready && "invisible opacity-0")}>
            <HeroStage />
          </div>
        </main>
      </section>
    </div>
  );
}

/** Flyers for the wall: real covers and gallery pictures, plus open spots for new talent. */
const invitations = [
  ["Your DJ set", "DJs welcome", "#8771f4"],
  ["Your next tour", "Guides welcome", "#2e82e6"],
  ["Your stage", "Hosts welcome", "#c2410c"],
  ["Your gallery", "Photographers welcome", "#35b998"],
  ["Your comedy night", "Comedians welcome", "#db6095"],
  ["Your film", "Videographers welcome", "#dfb758"],
];
function wallItems(businesses, requestPath, describe) {
  const real = [];
  for (const b of businesses) {
    const shared = { title: b.name, href: `/p/${b.slug}`, professions: describe(b), location: b.location, accent: b.accent };
    if (b.cover) real.push({ ...shared, image: b.cover, subtitle: b.tagline || b.location });
    for (const g of b.gallery || []) if (g.url) real.push({ ...shared, image: g.url, subtitle: g.caption || b.tagline });
  }
  const open = invitations.map(([title, subtitle, accent]) => ({ title, subtitle, accent, invitation: true, href: requestPath }));
  const mixed = [];
  const longest = Math.max(real.length, open.length);
  for (let i = 0; i < longest; i++) {
    if (real.length) mixed.push(real[i % real.length]);
    if (i % 2 === 0) mixed.push(open[(i / 2) % open.length]);
  }
  return mixed.length ? mixed : open;
}

function FlyerWall({ businesses, requestPath, describe }) {
  const navigate = useNavigate(),
    { mode } = useTheme();
  const [enabled, setEnabled] = useState(false),
    [ready, setReady] = useState(false),
    [hovered, setHovered] = useState(null);
  const hostRef = useRef(null);
  const items = useMemo(() => wallItems(businesses, requestPath, describe), [businesses, requestPath]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => (canRun3D() ? whenIdle(() => setEnabled(true), 2500) : undefined), []);
  useEffect(() => {
    if (!enabled || !items.length) return;
    let dispose,
      cancelled = false;
    setReady(false);
    import("./three/wall-scene.js")
      .then(async ({ createWallScene }) => {
        if (cancelled || !hostRef.current) return;
        dispose = await createWallScene(hostRef.current, {
          items,
          fog: getComputedStyle(document.documentElement).getPropertyValue("--paper").trim() || "#f6f0e6",
          onOpen: (href) => navigate(href),
          onHover: (item) => !cancelled && setHovered(item),
          onReady: () => !cancelled && setReady(true),
        });
        if (cancelled) dispose?.();
      })
      .catch((error) => {
        console.error("[promote] flyer wall could not start", error);
        setEnabled(false);
      });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [enabled, items, mode, navigate]);
  if (!enabled) return null;
  return (
    <div
      role="img"
      aria-label="A wall of flyers from talent on Promote. Use the list below to open a profile."
      className="relative mb-10 h-[min(62svh,600px)] min-h-[380px] overflow-hidden rounded-[32px] border border-line bg-paper [background-image:radial-gradient(ellipse_at_center,var(--surface),var(--paper)_70%)]"
    >
      <div ref={hostRef} className="absolute inset-0" />
      {!ready && <div className="skeleton absolute inset-6 rounded-[24px]" />}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 bg-gradient-to-t from-paper via-paper/70 to-transparent px-6 pt-16 pb-5">
        <p className="text-sm font-medium text-ink-2">Drag to look around. Hover a flyer to turn it over; click to open it.</p>
        {hovered && (
          <span className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-paper shadow-lg">
            {hovered.invitation ? "Claim this spot" : `Open ${hovered.title}`} <ArrowUpRight size={16} />
          </span>
        )}
      </div>
    </div>
  );
}

export function Platform({ discover = false }) {
  const { data, error, loading } = useRemote("/api/directory"),
    session = useSession(),
    { bootstrap } = session;
  const requestPath = workspaceRequestPathFor(session);
  const [query, setQuery] = useState(""),
    [category, setCategory] = useState("all");
  const businesses = (data?.businesses || []).filter(
    (b) =>
      (!query || `${b.name} ${b.location} ${b.bio}`.toLowerCase().includes(query.toLowerCase())) &&
      (category === "all" || b.professions.includes(category)),
  );
  const henry = data?.businesses.find((b) => b.slug === "mchenry");
  const featured = useMemo(
    () => ({
      slug: henry?.slug || "mchenry",
      name: henry?.name || "MC Henry",
      tagline: henry?.tagline || "Fine Boy Wey Mumu",
      accent: henry?.accent || "#c5f36b",
      avatar: henry?.avatar || henry?.appIcon || "/media/henry-identity.jpeg",
      flyer: "/media/henry-soiree.jpeg",
    }),
    [henry?.slug, henry?.name, henry?.tagline, henry?.accent, henry?.avatar, henry?.appIcon],
  );
  const professionNames = (b) =>
    b.professions
      .map((id) => bootstrap?.professions.find((p) => p.id === id)?.name.split(" / ")[0])
      .filter(Boolean)
      .slice(0, 2)
      .join(" and ");
  return (
    <div className="min-h-dvh bg-paper text-ink [background-image:var(--grain)]">
      <TenantIdentity />
      <PublicNav />
      {!discover && (
        <>
          <HeroStory requestPath={requestPath} featured={featured} />

          <section aria-label="Who Promote is for" className="border-y border-line bg-surface/60">
            <div className={cx(shell, "flex flex-wrap items-center gap-x-8 gap-y-4 py-6")}>
              <span className="font-display text-lg text-ink italic">Made for the people who make it happen</span>
              <ul className="flex flex-1 flex-wrap items-center gap-x-6 gap-y-3 lg:justify-end">
                {professionsStrip.map(([Icon, label]) => (
                  <li key={label} className="flex items-center gap-2 text-sm font-medium text-ink-2">
                    <Icon size={17} className="text-brand" /> {label}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </>
      )}

      {bootstrap?.directoryEnabled && (
        <section id="discover" className={cx(shell, "scroll-mt-24", discover ? "pt-14 pb-24" : "py-24 lg:py-32")}>
          <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <span className="eyebrow">Good people. Great experiences.</span>
              {discover ? (
                <h1 className="font-display text-[clamp(2.5rem,1.6rem+3.4vw,4.25rem)] leading-[1.02] font-[460] tracking-[-0.035em]">
                  Find your kind of energy.
                </h1>
              ) : (
                <h2 className="font-display text-[clamp(2.25rem,1.6rem+2.6vw,3.75rem)] leading-[1.02] font-[460] tracking-[-0.035em]">
                  Meet the people behind the moment.
                </h2>
              )}
              <p className="mt-4 text-lg text-muted">Find your next host, guide, creative or unforgettable night.</p>
            </div>
            {!discover && (
              <Link to="/discover" className="underlined-link">
                Explore the directory <ArrowUpRight size={17} />
              </Link>
            )}
          </div>
          {!discover && data?.businesses?.length > 0 && <FlyerWall businesses={data.businesses} requestPath={requestPath} describe={professionNames} />}
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div className="filter-chips" role="group" aria-label="Filter by profession">
              {[
                ["all", "Everyone"],
                ["mc", "MCs & hosts"],
                ["dj", "DJs"],
                ["organiser", "Organisers"],
                ["guide", "Tour guides"],
                ["creator", "Creators"],
              ].map(([id, label]) => (
                <button key={id} aria-pressed={category === id} className={category === id ? "selected" : ""} onClick={() => setCategory(id)}>
                  {label}
                </button>
              ))}
            </div>
            <label className="search-field max-sm:w-full">
              <Search size={17} />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, city or vibe…" aria-label="Search talent" />
            </label>
          </div>
          {loading ? (
            <Loading />
          ) : error ? (
            <ErrorState error={error} />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {businesses.map((b, index) => (
                <TalentCard key={b.id} business={b} professionNames={professionNames(b)} index={index} />
              ))}
              {!businesses.length && (
                <Empty icon={Search} title="Your next discovery is on its way">
                  Try another category or search. New businesses will appear here when they publish their profiles.
                </Empty>
              )}
              <Reveal index={businesses.length} className="relative flex flex-col justify-end overflow-hidden rounded-xl border border-dashed border-line-strong bg-brand-soft/60 p-7">
                <Sparkles aria-hidden="true" size={120} strokeWidth={1} className="absolute -top-4 -right-4 text-brand opacity-15" />
                <span className="eyebrow">This could be your space</span>
                <h3 className="font-display text-[2rem] leading-[1.05] font-[480] tracking-[-0.03em] text-ink">
                  You bring the talent. We’ll bring the platform.
                </h3>
                <p className="mt-3 text-[15px] text-muted">Your name. Your look. Your people.</p>
                <Link to={requestPath} className="btn btn-dark mt-6 self-start">
                  Request a workspace <ArrowUpRight />
                </Link>
              </Reveal>
            </div>
          )}
        </section>
      )}

      {!discover && (
        <>
          <section id="how-it-works" className="scroll-mt-20 border-y border-line bg-surface">
            <div className={cx(shell, "py-24 lg:py-32")}>
              <div className="mb-16 grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-end">
                <div>
                  <span className="eyebrow">Less back-and-forth. More doing.</span>
                  <h2 className="font-display text-[clamp(2.25rem,1.6rem+2.6vw,3.75rem)] leading-[1.02] font-[460] tracking-[-0.035em]">
                    Everything behind your next big moment.
                  </h2>
                </div>
                <p className="text-lg text-muted lg:text-right">
                  One home for your work.
                  <br />A smoother experience for your people.
                </p>
              </div>
              <ol className="grid gap-12 lg:grid-cols-3 lg:gap-0">
                {steps.map(({ icon: Icon, title, body }, i) => (
                  <Reveal as="li" key={title} index={i} className="relative max-lg:border-t max-lg:border-line max-lg:pt-10 max-lg:first:border-t-0 max-lg:first:pt-0 lg:border-l lg:border-line lg:px-8 lg:first:border-l-0 lg:first:pl-0">
                    <div className="mb-8 flex items-center justify-between">
                      <span className="font-display text-7xl leading-none font-[380] text-brand italic">{i + 1}</span>
                      <span className="grid size-12 place-items-center rounded-full border border-line text-ink-2">
                        <Icon size={22} />
                      </span>
                    </div>
                    <h3 className="font-display text-[1.75rem] font-[500] tracking-[-0.02em]">{title}</h3>
                    <p className="mt-3 max-w-[38ch] text-[15px] text-muted">{body}</p>
                  </Reveal>
                ))}
              </ol>
            </div>
          </section>

          <section id="built-for-you" className={cx(shell, "scroll-mt-20 py-24 lg:py-32")}>
            <div className="scroll-tilt-in relative grid items-center gap-12 overflow-hidden rounded-[32px] bg-inverse px-7 py-14 text-on-inverse [background-image:var(--grain)] sm:px-12 lg:grid-cols-[1.1fr_1fr] lg:px-16 lg:py-20">
              <div
                aria-hidden="true"
                className="absolute -top-40 -left-24 size-[480px] rounded-full opacity-40 blur-3xl"
                style={{ background: "radial-gradient(closest-side, var(--accent), transparent)" }}
              />
              <div className="relative">
                <span className="eyebrow text-accent-bright!">Whatever your stage looks like</span>
                <h2 className="font-display text-[clamp(2.25rem,1.6rem+2.6vw,3.75rem)] leading-[1.02] font-[440] tracking-[-0.035em] text-on-inverse">
                  Stop sending people everywhere. Give them your place.
                </h2>
                <Link to={requestPath} className="btn btn-primary btn-lg mt-9">
                  Request a workspace <ArrowUpRight />
                </Link>
              </div>
              <ul className="relative flex flex-wrap gap-2.5 [perspective:900px] lg:justify-end" aria-label="Supported professions">
                {bootstrap?.professions.map((p, i) => {
                  const Icon = icons[p.icon] || Sparkles;
                  return (
                    <li
                      key={p.id}
                      className={cx(
                        "flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-medium transition-transform duration-500 ease-(--ease-spring) hover:-translate-y-1 hover:[transform:rotateX(14deg)]",
                        i % 3 === 0 ? "border-transparent bg-accent text-on-accent" : "border-white/15 bg-white/5 text-on-inverse",
                      )}
                    >
                      <Icon size={16} />
                      {p.name.split(" / ")[0]}
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        </>
      )}

      {discover && bootstrap && !bootstrap.directoryEnabled && (
        <section className={cx(shell, "py-24")}>
          <Empty
            icon={Search}
            title="Discovery is currently turned off"
            action={
              <Link className="btn btn-dark" to="/">
                Back to Promote
              </Link>
            }
          >
            You can still visit an individual business through its own website address.
          </Empty>
        </section>
      )}
      <SiteFooter />
    </div>
  );
}
