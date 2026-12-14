import React, { useEffect, useState } from "react";
import {
  Link,
  NavLink,
  Navigate,
  useNavigate,
  useParams,
  useSearchParams,
  useLocation,
} from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowLeft,
  Sparkles,
  MapPin,
  CalendarDays,
  Mic,
  Compass,
  Camera,
  Disc3,
  Megaphone,
  Music2,
  Smile,
  Aperture,
  Video,
  Ticket,
  Check,
  CheckCircle2,
  ShieldCheck,
  Bell,
  Search,
  ChevronRight,
  ExternalLink,
  Clock3,
  Globe2,
  Play,
  Menu,
  X,
  Copy,
  Download,
  Smartphone,
  Users,
  LayoutDashboard,
  Mail,
  Instagram,
  Phone,
  Layers3,
  Settings2,
  CreditCard,
  Zap,
  Send,
  CalendarCheck2,
} from "lucide-react";
import { themeStyle } from "../shared/theme.mjs";
import { SponsorExperience } from "./sponsors";
import { PortfolioGallery } from "./gallery";
import { ProfessionalSections, TourInformation } from "./professional-public";
import {
  bookingDateLabel,
  professionFor,
  hasModule,
} from "../shared/professions.mjs";
import {
  buildSiteFlow,
  sitePresentation,
} from "../shared/site-flow.mjs";
import {
  api,
  useSession,
  useToast,
  useRemote,
  useLive,
  useAction,
  useCookieConsent,
  Brand,
  Button,
  Field,
  Empty,
  Loading,
  ErrorState,
  Badge,
  Avatar,
  Modal,
  InstallButton,
  PushButton,
  TenantIdentity,
  money,
  datetime,
  date,
  localDate,
  initials,
} from "./lib";

import {
  icons,
  PublicAccountIdentity,
  PublicNav,
  SiteFooter,
  workspaceRequestPathFor,
} from "./landing";
export { Platform, SiteFooter } from "./landing";
import { cx, ThemeToggle, Reveal, Tilt, PasswordInput } from "./ui";

function useBusiness(slugOverride) {
  const params = useParams(),
    { bootstrap } = useSession();
  const slug = slugOverride || params.slug || bootstrap?.tenant?.slug;
  const remote = useRemote(slug ? `/api/public/${slug}` : null);
  useEffect(() => {
    if (
      !remote.data ||
      !bootstrap?.requireTenantHost ||
      bootstrap.tenant ||
      !slug ||
      bootstrap.baseDomain === "localhost"
    )
      return;
    const prefix = `/p/${slug}`;
    const path = window.location.pathname.startsWith(prefix)
      ? window.location.pathname.slice(prefix.length) || "/"
      : "/";
    window.location.replace(
      `https://${slug}.${bootstrap.baseDomain}${path}${window.location.search}`,
    );
  }, [
    remote.data?.business?.id,
    bootstrap?.requireTenantHost,
    bootstrap?.tenant?.slug,
    bootstrap?.baseDomain,
    slug,
  ]);
  return { ...remote, slug };
}
function ArtistHeader({ business, flow }) {
  const [menu, setMenu] = useState(false),
    { user, memberships, bootstrap } = useSession(),
    canManageBusiness =
      user?.role === "admin" ||
      memberships.some((membership) => membership.slug === business.slug),
    links = flow
      ? flow.navigation
      : [
          ...(business.features.bookings
            ? [
                {
                  href: `/p/${business.slug}/book`,
                  label: "Book an experience",
                },
              ]
            : []),
          ...(business.features.events ||
          (business.features.tours &&
            hasModule(business, "tours", bootstrap?.professions))
            ? [
                {
                  href: `/p/${business.slug}/events`,
                  label: "Events & updates",
                },
              ]
            : []),
        ];
  return (
    <header className="artist-header has-profession-nav">
      <div className="container">
        <Link to={`/p/${business.slug}`} className="artist-wordmark">
          <Avatar business={business} size="small" />
          <strong className="artist-brand-name">{business.name}</strong>
          <span>{"\u2733"}</span>
        </Link>
        <nav
          className={menu ? "open" : ""}
          aria-label={`${business.name} navigation`}
        >
          <Link
            to={`/p/${business.slug}#site-intro`}
            onClick={() => setMenu(false)}
          >
            About
          </Link>
          {links.map((link) => (
            <Link key={link.href} to={link.href} onClick={() => setMenu(false)}>
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="header-actions">
          <InstallButton business={business} compact />
          {user && !canManageBusiness ? (
            <PublicAccountIdentity user={user} />
          ) : (
            <Link
              className="artist-login"
              to={
                user
                  ? `/dashboard/${business.slug}`
                  : `/login?business=${business.slug}`
              }
              aria-label="Open business workspace"
            >
              <LayoutDashboard size={19} />
            </Link>
          )}
          <button
            type="button"
            className="icon-btn mobile-menu"
            aria-label="Toggle navigation"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
function CookieSettingsLink() {
  const { openCookieSettings } = useCookieConsent();
  return (
    <button type="button" onClick={openCookieSettings} className="inline-flex min-h-10 items-center underline-offset-4 hover:underline">
      Cookie settings
    </button>
  );
}
function ArtistFooter({ business }) {
  return (
    <footer className="artist-footer container">
      <span className="artist-wordmark">
        {business.name}
        <span>{"\u2733"}</span>
      </span>
      <p>{business.tagline || "Make it an experience."}</p>
      <span className="flex flex-wrap items-center justify-end gap-x-5 gap-y-2">
        <CookieSettingsLink />
        <Link to="/" className="inline-flex min-h-10 items-center">
          Powered by <strong>Techverse {"\u2197"}</strong>
        </Link>
      </span>
    </footer>
  );
}
function ArtistLayout({ business, data, flow: providedFlow, children }) {
  const { pathname } = useLocation(),
    { bootstrap } = useSession(),
    flow =
      providedFlow ||
      (data?.professional ? buildSiteFlow(data, bootstrap?.professions) : null),
    presentation =
      flow?.presentation || sitePresentation(business, bootstrap?.professions),
    focused =
      pathname.includes("/book") ||
      pathname.startsWith("/manage") ||
      /\/events\/[^/]+$/.test(pathname);
  return (
    <div
      className={
        "artist-site theme-" +
        (business.themeMode || "dark") +
        " profession-" +
        presentation.role.baseId
      }
      data-primary-profession={presentation.role.id}
      style={themeStyle(business)}
    >
      <TenantIdentity business={business} />
      <ArtistHeader business={business} flow={flow} />
      {business.status !== "active" && (
        <div className="availability-banner">
          New bookings are temporarily unavailable. Existing customers can still
          open their private booking and ticket links.
        </div>
      )}
      <SponsorExperience business={business}>{children}</SponsorExperience>
      <ArtistFooter business={business} />
      {business.phone && !focused && (
        <a
          className="whatsapp-link"
          href={"https://wa.me/" + business.phone.replace(/\D/g, "")}
          target="_blank"
          rel="noreferrer"
        >
          <Phone size={17} /> Let's talk <ArrowUpRight size={15} />
        </a>
      )}
    </div>
  );
}
function ProfileServices({ data, flow }) {
  const b = data.business,
    copy = flow.presentation;
  return (
    <section
      id="services"
      data-profile-section="services"
      className="container artist-services"
    >
      <div className="section-top">
        <div>
          <span className="eyebrow">Let's make something happen</span>
          <h2>
            {copy.serviceTitle[0]}
            <br />
            {copy.serviceTitle[1]}
          </h2>
        </div>
        <p>{copy.serviceIntro}</p>
      </div>
      <div className="services-grid">
        {data.services.map((service, index) => {
          const Icon = icons[service.icon] || Sparkles;
          return (
            <Tilt
              as={Link}
              max={6}
              key={service.id}
              to={`/p/${b.slug}/book?service=${service.id}`}
              className="service-card"
            >
              <div>
                <Icon size={27} />
              </div>
              <h3>{service.title}</h3>
              <p>{service.description}</p>
              <span className="service-bottom">
                {service.priceMode === "fixed"
                  ? money(service.price, service.currency)
                  : "Let's discuss your plans"}
                <ArrowUpRight size={22} />
              </span>
            </Tilt>
          );
        })}
      </div>
    </section>
  );
}
function ProfileGallery({ business, flow }) {
  return (
    <section
      id="the-work"
      data-profile-section="gallery"
      className="container artist-gallery"
    >
      <div className="section-top">
        <div>
          <span className="eyebrow">{flow.presentation.galleryEyebrow}</span>
          <h2>{flow.presentation.galleryTitle}</h2>
        </div>
        <div className="social-links">
          {Object.entries(business.social || {})
            .filter(([, url]) => url)
            .map(([name, url]) => (
              <a key={name} href={url} target="_blank" rel="noreferrer">
                {name}
                <ArrowUpRight size={16} />
              </a>
            ))}
        </div>
      </div>
      <PortfolioGallery business={business} />
    </section>
  );
}
function ProfileDates({ business, flow }) {
  return (
    <section
      id="dates"
      data-profile-section="events"
      className="container artist-events"
    >
      <div className="section-top">
        <div>
          <span className="eyebrow">See you out there</span>
          <h2>
            {flow.presentation.role.baseId === "musician"
              ? "Catch me live."
              : flow.presentation.role.baseId === "comedian"
                ? "A date for a good laugh."
                : "Next on the calendar."}
          </h2>
        </div>
        <Link to={`/p/${business.slug}/events`} className="text-link">
          All dates <ArrowUpRight size={17} />
        </Link>
      </div>
      <div className="events-grid">
        {flow.events.slice(0, 3).map((event) => (
          <EventCard key={event.id} event={event} business={business} />
        ))}
      </div>
    </section>
  );
}
function ProfileAction({ action, className }) {
  if (!action) return null;
  const content = (
    <>
      {action.label}
      <ArrowUpRight size={20} />
    </>
  );
  return action.kind === "link" ? (
    <Link className={className} to={action.href}>
      {content}
    </Link>
  ) : (
    <a className={className} href={action.href}>
      {content}
    </a>
  );
}
export function Profile({ slugOverride }) {
  const { data, loading, error, refresh, slug } = useBusiness(slugOverride),
    session = useSession(),
    { hash } = useLocation();
  useLive(slug, refresh);
  useEffect(() => {
    if (!data || !hash) return;
    let id;
    try {
      id = decodeURIComponent(hash.slice(1));
    } catch {
      return;
    }
    const frame = requestAnimationFrame(() =>
      document.getElementById(id)?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
      }),
    );
    return () => cancelAnimationFrame(frame);
  }, [hash, !!data, slug]);
  if (loading || (!data && !error)) return <Loading />;
  if (error) return <ErrorState error={error} retry={refresh} />;
  const b = data.business,
    flow = buildSiteFlow(data, session.bootstrap?.professions),
    copy = flow.presentation;
  const renderSection = (section) =>
    section.type === "services" ? (
      <ProfileServices data={data} flow={flow} />
    ) : section.type === "gallery" ? (
      <ProfileGallery business={b} flow={flow} />
    ) : section.type === "events" ? (
      <ProfileDates business={b} flow={flow} />
    ) : null;
  return (
    <ArtistLayout business={b} data={data} flow={flow}>
      <main>
        <section id="site-intro" className="artist-hero container">
          <div className="artist-hero-copy">
            <span className="eyebrow">
              <span className="status-dot" />
              {flow.roles
                .map((role) => role.shortName)
                .join(" \u00b7 ")}
            </span>
            <h1>{b.headline || copy.role.title}</h1>
            <span className="artist-tagline">{b.tagline}</span>
            <p>{b.bio}</p>
            <div className="hero-buttons">
              <ProfileAction
                action={flow.hero}
                className="btn btn-accent btn-lg"
              />
              <ProfileAction action={flow.secondary} className="text-link" />
            </div>
            <div className="artist-location">
              <MapPin size={16} />
              {b.location}
              {b.verified && (
                <span>
                  <ShieldCheck size={16} /> Verified profile
                </span>
              )}
            </div>
          </div>
          <div className="artist-photo">
            <div className="artist-photo-inner">
              {b.cover ? (
                <img src={b.cover} alt={b.name} />
              ) : (
                <div className="artist-initials">{initials(b.name)}</div>
              )}
              <div className="artist-photo-shade" />
              <span className="artist-photo-sticker" aria-hidden="true">
                {"\u2733"}
                <small>
                  {copy.sticker[0]}
                  <br />
                  {copy.sticker[1]}
                </small>
              </span>
              <div className="artist-photo-caption">
                <span>{b.name.toUpperCase()}</span>
                <small>{b.location || "Available for enquiries"}</small>
              </div>
            </div>
            <span className="photo-edge-note" aria-hidden="true">{copy.edge}</span>
          </div>
        </section>
        {copy.ticker && (
          <div className="artist-ticker">
            <div>
              {[0, 1, 2].map((index) => (
                <span key={index}>
                  {b.name.toUpperCase()} <b>{"\u2733"}</b>{" "}
                  {b.tagline || copy.role.title.toUpperCase()} <b>{"\u2733"}</b>{" "}
                  {copy.preview[0].toUpperCase()} <b>{"\u2733"}</b>
                </span>
              ))}
            </div>
          </div>
        )}
        <ProfessionalSections
          data={data}
          flow={flow}
          renderSection={renderSection}
        />
        {b.features.notifications && (
          <section className="container profile-follow">
            <div>
              <span className="eyebrow">Stay in the loop</span>
              <h2>Updates from {b.name}.</h2>
              <p>
                Be the first to hear about new event dates and announcements.
              </p>
            </div>
            <PushButton business={b} />
          </section>
        )}
        <section id="contact" className="artist-final container">
          <span>Have something in mind?</span>
          <h2>
            {copy.contactTitle[0]}
            <br />
            <em>{copy.contactTitle[1]}</em>
          </h2>
          <Link
            to={
              b.features.bookings && data.services.length
                ? `/p/${slug}/book`
                : `mailto:${b.email}`
            }
            className="btn btn-accent btn-lg"
          >
            {b.features.bookings && data.services.length
              ? copy.bookLabel
              : "Get in touch"}
            <ArrowUpRight size={21} />
          </Link>
          {Object.values(b.social || {}).some(Boolean) &&
            !flow.sections.some((section) => section.type === "gallery") && (
              <div className="social-links">
                {Object.entries(b.social)
                  .filter(([, url]) => url)
                  .map(([name, url]) => (
                    <a key={name} href={url} target="_blank" rel="noreferrer">
                      {name}
                      <ArrowUpRight size={16} />
                    </a>
                  ))}
              </div>
            )}
        </section>
      </main>
    </ArtistLayout>
  );
}
export function EventCard({ event: e, business: b }) {
  return (
    <Link to={`/p/${b.slug}/events/${e.id}`} className="event-card">
      <div className="event-image">
        {e.image ? (
          <img src={e.image} alt={e.title} />
        ) : (
          <div className="event-art">
            <Ticket size={60} />
            <span>{b.name}</span>
          </div>
        )}
        <span className="event-date">
          <strong>
            {date(e.startsAt, {
              day: "2-digit",
              month: undefined,
              year: undefined,
            })}
          </strong>
          <small>
            {date(e.startsAt, {
              day: undefined,
              month: "short",
              year: undefined,
            })}
          </small>
        </span>
        <Badge
          status={
            e.cancelled
              ? "cancelled"
              : e.tiers.every((t) => t.price === 0)
                ? "free"
                : "paid"
          }
        />
      </div>
      <div className="event-info">
        <h3>{e.title}</h3>
        <p>
          <MapPin size={15} />
          {e.venue}
        </p>
        <div>
          <span>
            {e.remaining === 0
              ? "Sold out"
              : e.tiers.every((t) => t.price === 0)
                ? "Free entry · registration required"
                : `From ${money(Math.min(...e.tiers.map((t) => t.price)), e.currency)}`}
          </span>
          <ArrowUpRight size={18} />
        </div>
      </div>
    </Link>
  );
}
export function EventsPage() {
  const { data, slug, loading, error, refresh } = useBusiness();
  useLive(slug, refresh);
  if (loading || (!data && !error)) return <Loading />;
  if (error) return <ErrorState error={error} />;
  const b = data.business;
  return (
    <ArtistLayout business={b} data={data}>
      <main className="container artist-page">
        <span className="eyebrow">The good stuff happens here</span>
        <div className="section-top">
          <h1>
            Out there.
            <br />
            Together.
          </h1>
          {b.features.notifications && <PushButton business={b} />}
        </div>
        {b.features.events ||
        (b.features.tours &&
          hasModule(
            b,
            "tours",
            data.professional?.roles?.map((role) => ({
              ...role,
              blueprint: role.baseId,
            })),
          )) ? (
          <>
            <div className="events-grid">
              {data.events.map((e) => (
                <EventCard key={e.id} event={e} business={b} />
              ))}
            </div>
            {!data.events.length && (
              <Empty icon={CalendarDays} title="No dates announced just yet">
                Enable event updates and check back for the next experience.
              </Empty>
            )}
          </>
        ) : (
          <Empty title="Events are not available here">
            Visit the profile to explore other services.
          </Empty>
        )}
        <section className="announcements">
          <h2>From {b.name}</h2>
          {data.announcements.length ? (
            data.announcements.map((n) => (
              <article key={n.id}>
                <span className="notice-icon">
                  <Bell size={19} />
                </span>
                <div>
                  <small>{datetime(n.created_at)}</small>
                  <h3>{n.title}</h3>
                  <p>{n.body}</p>
                </div>
              </article>
            ))
          ) : (
            <p className="muted">
              Announcements and event updates will appear here.
            </p>
          )}
        </section>
      </main>
    </ArtistLayout>
  );
}
export function BookPage() {
  const remote = useBusiness(),
    { data, slug, loading, error } = remote,
    [search] = useSearchParams(),
    navigate = useNavigate(),
    action = useAction();
  const [serviceId, setServiceId] = useState(search.get("service") || ""),
    [answers, setAnswers] = useState({}),
    [start, setStart] = useState("");
  const availability = useRemote(
    slug ? `/api/public/${slug}/availability` : null,
  );
  if (loading || (!data && !error)) return <Loading />;
  if (error) return <ErrorState error={error} />;
  const b = data.business,
    selected = data.services.find(
      (s) => s.id === (serviceId || data.services[0]?.id),
    );
  const submit = (e) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    action.run(async () => {
      const result = await api(`/api/public/${slug}/bookings`, {
        method: "POST",
        body: {
          serviceId: selected.id,
          name: form.get("name"),
          email: form.get("email"),
          phone: form.get("phone"),
          startsAt: new Date(start).toISOString(),
          answers,
          notes: form.get("notes") || "",
        },
      });
      navigate(`/manage/bookings/${result.id}?access=${result.access}`);
    });
  };
  return (
    <ArtistLayout business={b} data={data}>
      <main className="container booking-layout">
        <aside>
          <Link to={`/p/${slug}`} className="back-link">
            <ArrowLeft size={15} /> Back to {b.name}
          </Link>
          <span className="eyebrow">Something good starts here</span>
          <h1>
            Tell me
            <br />
            the plan.
          </h1>
          <p>
            Choose a service and share a few details. I’ll confirm availability
            and send you the agreed price before you pay.
          </p>
          <ol className="booking-steps">
            <li className="current">
              <span>01</span>
              <div>
                <strong>Make an enquiry</strong>
                <small>Your idea, date and details.</small>
              </div>
            </li>
            <li>
              <span>02</span>
              <div>
                <strong>Get the green light</strong>
                <small>Availability and price confirmed.</small>
              </div>
            </li>
            <li>
              <span>03</span>
              <div>
                <strong>Make it official</strong>
                <small>Pay, upload your proof, get confirmed.</small>
              </div>
            </li>
          </ol>
          <span className="secure-note">
            <ShieldCheck size={17} /> Your details stay private.
          </span>
        </aside>
        <section className="booking-form-panel">
          {b.status !== "active" ? (
            <Empty title="Bookings are temporarily paused">
              Contact {b.name} for assistance with new enquiries.
            </Empty>
          ) : !selected ? (
            <Empty title="Services are being prepared">
              Please get in touch directly for now.
            </Empty>
          ) : (
            <form onSubmit={submit}>
              <p className="mb-4 text-[13px] text-muted">
                Fields marked <span aria-hidden="true" className="text-danger">*</span>
                <span className="sr-only">with an asterisk</span> are required.
              </p>
              <span className="form-eyebrow">Your experience</span>
              <div className="service-selector">
                {data.services.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={selected.id === s.id ? "selected" : ""}
                    onClick={() => {
                      setServiceId(s.id);
                      setAnswers({});
                    }}
                  >
                    <span>{s.title}</span>
                    {selected.id === s.id ? (
                      <CheckCircle2 size={19} />
                    ) : (
                      <span className="radio-circle" />
                    )}
                  </button>
                ))}
              </div>
              {selected.deliverables?.length > 0 && (
                <ul className="booking-inclusions">
                  {selected.deliverables.map((item, index) => (
                    <li key={index}>
                      <Check size={14} />
                      {item}
                    </li>
                  ))}
                </ul>
              )}
              <div className="selected-service-info">
                <Clock3 size={16} />
                <span>
                  Approximately {selected.duration} hours ·{" "}
                  {selected.priceMode === "fixed"
                    ? money(selected.price, selected.currency)
                    : "Price agreed after your enquiry"}
                </span>
              </div>
              <h3>When are we making it happen?</h3>
              <Field
                label={bookingDateLabel(
                  selected.category,
                  data.professional?.roles?.map((role) => ({
                    ...role,
                    blueprint: role.baseId,
                  })),
                )}
                hint={`Shown in your device’s time zone (${Intl.DateTimeFormat().resolvedOptions().timeZone}). The business will confirm availability.`}
              >
                <input
                  type="datetime-local"
                  min={localDate()}
                  required
                  value={start}
                  onChange={(e) => setStart(e.target.value)}
                />
              </Field>
              {(availability.data?.blocks?.length > 0 ||
                availability.data?.unavailable?.length > 0) && (
                <p className="small muted">
                  Some dates are unavailable. Your requested time is checked
                  when you submit.
                </p>
              )}
              <div className="form-divider" />
              <h3>A little about you</h3>
              <div className="form-grid">
                <Field label="Your name">
                  <input
                    name="name"
                    autoComplete="name"
                    required
                    maxLength={120}
                    placeholder="What should we call you?"
                  />
                </Field>
                <Field label="Email address">
                  <input
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    placeholder="you@example.com"
                  />
                </Field>
                <Field label="Phone / WhatsApp" className="span-2">
                  <input
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    required
                    minLength={6}
                    maxLength={40}
                    placeholder="Include your country code"
                  />
                </Field>
              </div>
              <div className="form-divider" />
              <h3>The details that make it yours</h3>
              {(selected.questions || []).map((q) => (
                <Field
                  key={q.key}
                  label={`${q.label}${q.required ? " *" : ""}`}
                >
                  {q.type === "select" ? (
                    <select
                      required={q.required}
                      value={answers[q.key] || ""}
                      onChange={(e) =>
                        setAnswers({ ...answers, [q.key]: e.target.value })
                      }
                    >
                      <option value="">Choose an option</option>
                      {q.options.map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  ) : q.type === "textarea" ? (
                    <textarea
                      required={q.required}
                      value={answers[q.key] || ""}
                      onChange={(e) =>
                        setAnswers({ ...answers, [q.key]: e.target.value })
                      }
                    />
                  ) : (
                    <input
                      type={q.type === "number" ? "number" : "text"}
                      min={q.type === "number" ? 0 : undefined}
                      required={q.required}
                      value={answers[q.key] || ""}
                      onChange={(e) =>
                        setAnswers({ ...answers, [q.key]: e.target.value })
                      }
                    />
                  )}
                </Field>
              ))}
              <Field label="Anything else I should know? (optional)">
                <textarea
                  name="notes"
                  maxLength={3000}
                  placeholder="The occasion, the vibe, special requests…"
                />
              </Field>
              {action.error && (
                <p role="alert" className="form-error">
                  {action.error}
                </p>
              )}
              <Button
                type="submit"
                variant="dark"
                busy={action.busy}
                className="full"
              >
                Send my enquiry <ArrowUpRight size={18} />
              </Button>
              <p className="form-footnote">
                You won’t be asked to pay until availability and the price are
                confirmed.
              </p>
            </form>
          )}
        </section>
      </main>
    </ArtistLayout>
  );
}
export function EventPage() {
  const { data, slug, loading, error } = useBusiness(),
    { eventId } = useParams(),
    action = useAction(),
    navigate = useNavigate();
  const [tierId, setTierId] = useState(""),
    [quantity, setQuantity] = useState(1);
  if (loading || (!data && !error)) return <Loading />;
  if (error) return <ErrorState error={error} />;
  const b = data.business,
    e = data.events.find((e) => e.id === eventId);
  if (!e)
    return (
      <ArtistLayout business={b} data={data}>
        <Empty title="Event not found">
          This event may not be published yet.
        </Empty>
      </ArtistLayout>
    );
  const tier = e.tiers.find((t) => t.id === (tierId || e.tiers[0].id)),
    closed =
      e.cancelled ||
      e.startsAt < new Date().toISOString() ||
      b.status !== "active" ||
      e.remaining === 0;
  const submit = (ev) => {
    ev.preventDefault();
    const form = new FormData(ev.currentTarget);
    action.run(async () => {
      const r = await api(`/api/public/${slug}/orders`, {
        method: "POST",
        body: {
          eventId: e.id,
          tierId: tier.id,
          quantity,
          name: form.get("name"),
          email: form.get("email"),
          phone: form.get("phone"),
        },
      });
      navigate(`/manage/orders/${r.id}?access=${r.access}`);
    });
  };
  return (
    <ArtistLayout business={b} data={data}>
      <main className="container event-detail">
        <Link
          to={e.kind === "tour" ? `/p/${slug}#tours` : `/p/${slug}/events`}
          className="back-link"
        >
          <ArrowLeft size={15} />{" "}
          {e.kind === "tour" ? "Back to tours" : "All events"}
        </Link>
        <div className="event-detail-grid">
          <div>
            <div className="event-detail-poster">
              {e.image ? (
                <img src={e.image} alt={e.title} />
              ) : (
                <div className="event-art">
                  <Ticket size={100} />
                  <h2>{e.title}</h2>
                  <span>{b.name}</span>
                </div>
              )}
            </div>
            <span className="eyebrow">
              BROUGHT TO YOU BY {b.name.toUpperCase()}
            </span>
            <h1>{e.title}</h1>
            <div className="event-meta">
              <span>
                <CalendarDays size={18} />
                {datetime(e.startsAt)}
              </span>
              <span>
                <MapPin size={18} />
                {e.venue}
              </span>
            </div>
            <p className="event-description">{e.description}</p>
            {e.address && <p className="muted">{e.address}</p>}
            {e.lineup?.length > 0 && (
              <section className="event-performers">
                <h2>The lineup.</h2>
                <div>
                  {e.lineup.map((person, index) => (
                    <article key={index}>
                      <strong>{person.name}</strong>
                      {person.role && <small>{person.role}</small>}
                    </article>
                  ))}
                </div>
              </section>
            )}
            {e.kind === "tour" && <TourInformation event={e} />}
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.venue + " " + e.address)}`}
              target="_blank"
              rel="noreferrer"
              className="underlined-link"
            >
              Get directions <ArrowUpRight size={16} />
            </a>
          </div>
          <form className="ticket-checkout" onSubmit={submit}>
            <span className="eyebrow">Your way in</span>
            <h2>Make it a date.</h2>
            <p>
              {e.remaining} {e.kind === "tour" ? "tour places" : "ticket(s)"}{" "}
              remaining
            </p>
            {e.cancelled ? <Badge status="cancelled" /> : null}
            <div className="ticket-tiers">
              {e.tiers.map((t) => (
                <button
                  type="button"
                  key={t.id}
                  onClick={() => setTierId(t.id)}
                  className={t.id === tier.id ? "selected" : ""}
                >
                  <span>{t.name}</span>
                  <strong>
                    {t.price === 0 ? "Free" : money(t.price, e.currency)}
                  </strong>
                </button>
              ))}
            </div>
            <Field
              label={
                e.kind === "tour"
                  ? "Number of tour places"
                  : "Number of tickets"
              }
            >
              <select
                value={quantity}
                onChange={(ev) => setQuantity(Number(ev.target.value))}
              >
                {Array.from(
                  { length: Math.max(1, Math.min(10, e.remaining)) },
                  (_, i) => (
                    <option key={i + 1} value={i + 1}>
                      {i + 1}
                    </option>
                  ),
                )}
              </select>
            </Field>
            <Field label="Your name">
              <input name="name" required maxLength={120} />
            </Field>
            <Field label="Email address">
              <input name="email" type="email" required />
            </Field>
            <Field label="Phone / WhatsApp">
              <input name="phone" type="tel" required minLength={6} />
            </Field>
            <div className="checkout-total">
              <span>Total</span>
              <strong>
                {tier.price === 0
                  ? "Free"
                  : money(tier.price * quantity, e.currency)}
              </strong>
            </div>
            {action.error && (
              <p className="form-error" role="alert">
                {action.error}
              </p>
            )}
            <Button
              type="submit"
              variant="dark"
              className="full"
              disabled={closed}
              busy={action.busy}
            >
              {closed
                ? e.kind === "tour"
                  ? "Places unavailable"
                  : "Tickets unavailable"
                : tier.price === 0
                  ? e.kind === "tour"
                    ? "Reserve my places"
                    : "Get my tickets"
                  : "Continue to payment"}
              <ArrowUpRight size={18} />
            </Button>
            <small>
              {tier.price === 0
                ? "Your tickets will be issued immediately."
                : "Pay by transfer and upload your screenshot. Tickets are issued after the organiser verifies receipt."}
            </small>
          </form>
        </div>
      </main>
    </ArtistLayout>
  );
}

export function ProofForm({
  amount,
  currency,
  accounts,
  endpoint,
  headers,
  onSuccess,
}) {
  const action = useAction(),
    selected = (accounts || []).filter((a) => a.currency === currency);
  const submit = (e) => {
    e.preventDefault();
    const body = new FormData(e.currentTarget);
    body.set("amount", String(amount));
    body.set("currency", currency);
    action.run(async () => {
      await api(endpoint, { method: "POST", body, headers });
      onSuccess?.();
    }, "Payment proof sent for verification");
  };
  return (
    <div className="proof-form">
      <div className="amount-due">
        <span>Amount due</span>
        <strong>{money(amount, currency)}</strong>
      </div>
      {selected.map((a) => (
        <div className="receiving-account" key={a.id}>
          <Badge>{a.type === "momo" ? "Mobile Money" : "Bank transfer"}</Badge>
          <h3>{a.provider}</h3>
          <strong className="account-number">{a.number}</strong>
          <span>{a.holder}</span>
          <p>{a.instructions}</p>
        </div>
      ))}
      {!selected.length ? (
        <p className="form-error">
          Payment details are not configured for this currency. Contact the
          account owner before making a transfer.
        </p>
      ) : (
        <form onSubmit={submit}>
          <Field label="Transaction reference / sender’s name">
            <input
              name="reference"
              required
              minLength={2}
              maxLength={120}
              placeholder="Help us identify your transfer"
            />
          </Field>
          <Field
            label="Payment screenshot"
            hint="JPG, PNG or WebP · up to 8 MB"
          >
            <input
              type="file"
              name="proof"
              accept="image/png,image/jpeg,image/webp"
              required
            />
          </Field>
          {action.error && (
            <p className="form-error" role="alert">
              {action.error}
            </p>
          )}
          <Button
            type="submit"
            variant="dark"
            busy={action.busy}
            className="full"
          >
            Submit payment proof <Send size={17} />
          </Button>
          <p className="small muted">
            Your payment is confirmed after the recipient checks that the money
            arrived.
          </p>
        </form>
      )}
    </div>
  );
}
export function GuestPage() {
  const { kind, id } = useParams(),
    [search] = useSearchParams(),
    token = search.get("access") || "",
    toast = useToast();
  const [data, setData] = useState(null),
    [error, setError] = useState("");
  const headers = { Authorization: `Bearer ${token}` };
  useEffect(() => {
    let alive = true;
    const load = () =>
      api(`/api/guest/${kind}/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((d) => {
          if (alive) {
            setData(d);
            setError("");
          }
        })
        .catch((e) => {
          if (alive) setError(e.message);
        });
    load();
    const timer = setInterval(load, 15000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [kind, id, token]);
  if (error) return <ErrorState error={error} />;
  if (!data) return <Loading />;
  const item = data.booking || data.order,
    b = data.business,
    isBooking = !!data.booking;
  const refresh = async () =>
    setData(await api(`/api/guest/${kind}/${id}`, { headers }));
  const statusText = {
    requested: "Your enquiry is with us.",
    awaiting_payment: isBooking
      ? "Your date is available. Let’s make it official."
      : "Your tickets are reserved. Complete your payment.",
    awaiting_review: "Payment proof received. We’re checking it.",
    confirmed: isBooking
      ? "You’re booked. Let the good times begin."
      : "You’re on the list. Here are your tickets.",
    declined: "This request couldn’t be accepted.",
    cancelled: "This booking has been cancelled.",
    expired: "The payment reservation has expired.",
  };
  return (
    <ArtistLayout business={b} data={data}>
      <main className="container guest-page">
        <div className="guest-heading">
          <span className="receipt-icon">
            {item.status === "confirmed" ? (
              <CheckCircle2 size={33} />
            ) : (
              <CalendarCheck2 size={33} />
            )}
          </span>
          <Badge status={item.status} />
          <h1>{statusText[item.status] || "Your request"}</h1>
          <p>
            Hi {item.name}. Keep this private link to check progress and
            retrieve your details.
          </p>
          <Button
            variant="secondary"
            onClick={async () => {
              await navigator.clipboard.writeText(window.location.href);
              toast("Private link copied. Keep it somewhere safe.");
            }}
            icon={<Copy size={16} />}
          >
            Save my private link
          </Button>
        </div>
        <div className="receipt-layout">
          <section className="receipt-card">
            <span className="eyebrow">
              {isBooking ? "Your booking" : "Your order"}
            </span>
            <h2>{item.serviceTitle || item.eventTitle}</h2>
            <dl>
              <div>
                <dt>Reference</dt>
                <dd className="mono">{item.id.slice(-12).toUpperCase()}</dd>
              </div>
              <div>
                <dt>Name</dt>
                <dd>{item.name}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{item.email}</dd>
              </div>
              <div>
                <dt>Date</dt>
                <dd>{datetime(item.starts_at || data.event?.startsAt)}</dd>
              </div>
              {!isBooking && (
                <div>
                  <dt>Tickets</dt>
                  <dd>
                    {item.quantity} × {item.tierName}
                  </dd>
                </div>
              )}
              {item.amount !== null && (
                <div>
                  <dt>Total</dt>
                  <dd>{money(item.amount, item.currency)}</dd>
                </div>
              )}
              {item.payBy && (
                <div>
                  <dt>Payment deadline</dt>
                  <dd>{datetime(item.payBy)}</dd>
                </div>
              )}
              {item.expires_at && item.status === "awaiting_payment" && (
                <div>
                  <dt>Reserved until</dt>
                  <dd>{datetime(item.expires_at)}</dd>
                </div>
              )}
            </dl>
            {item.response && (
              <div className="info-banner">{item.response}</div>
            )}
            {data.event?.cancelled && (
              <div className="alert-banner">
                This event was cancelled. Contact the organiser about your
                order.
              </div>
            )}
            {data.proofs?.map((p) => (
              <div className="proof-history" key={p.id}>
                <Badge status={p.status} />
                <span>{datetime(p.created_at)}</span>
                {p.note && <p>{p.note}</p>}
              </div>
            ))}
          </section>
          <section>
            {item.status === "awaiting_payment" ? (
              <div className="receipt-card">
                <h2>Pay & send your proof</h2>
                <ProofForm
                  amount={item.amount}
                  currency={item.currency}
                  accounts={data.paymentAccounts}
                  headers={headers}
                  endpoint={`/api/guest/${kind}/${id}/proof`}
                  onSuccess={refresh}
                />
              </div>
            ) : item.status === "awaiting_review" ? (
              <div className="receipt-card">
                <Empty
                  icon={ShieldCheck}
                  title="Your screenshot is being reviewed"
                >
                  You don’t need to submit it again. This page updates
                  automatically when the payment is checked.
                </Empty>
              </div>
            ) : item.status === "requested" ? (
              <div className="receipt-card">
                <Empty icon={Clock3} title="We’ll confirm availability first">
                  Your request is saved. Return using this private link to see
                  the agreed price and payment details once accepted.
                </Empty>
              </div>
            ) : null}
            {data.tickets?.length > 0 && (
              <div className="issued-tickets">
                {data.tickets.map((t, i) => (
                  <article className="issued-ticket" key={t.id}>
                    <div>
                      <span className="eyebrow">{b.name} · ADMIT ONE</span>
                      <h3>{item.eventTitle}</h3>
                      <p>
                        {item.name} · {item.tierName}
                      </p>
                    </div>
                    <img
                      src={`/api/guest/orders/${id}/qr/${t.code}?access=${encodeURIComponent(token)}`}
                      alt={`Entry QR code for ticket ${i + 1}`}
                    />
                    <span className="mono">
                      {t.id.slice(-10).toUpperCase()}
                    </span>
                    <Badge status={t.checked_at ? "checked_in" : "confirmed"}>
                      {t.checked_at ? "Already checked in" : "Ready for entry"}
                    </Badge>
                  </article>
                ))}
                <Button
                  variant="secondary"
                  onClick={() => window.print()}
                  icon={<Download size={16} />}
                >
                  Print / save tickets
                </Button>
              </div>
            )}
          </section>
        </div>
      </main>
    </ArtistLayout>
  );
}

function AuthShell({ children, title, subtitle, business }) {
  return (
    <div className="grid min-h-dvh bg-paper text-ink lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <aside className="relative isolate flex flex-col justify-between overflow-hidden bg-inverse p-8 text-on-inverse [background-image:var(--grain)] max-lg:hidden xl:p-12">
        <div aria-hidden="true" className="absolute -bottom-48 -left-40 -z-10 size-[620px] rounded-full opacity-50 blur-3xl" style={{ background: "radial-gradient(closest-side, var(--accent), transparent)" }} />
        <div aria-hidden="true" className="absolute -top-32 right-[-10%] -z-10 size-[420px] rounded-full opacity-25 blur-3xl" style={{ background: "radial-gradient(closest-side, var(--secondary), transparent)" }} />
        <Brand dark />
        <div className="max-w-lg">
          <p className="enter font-display text-xl text-accent-bright italic">Your next chapter starts here</p>
          <h2 className="enter mt-4 font-display text-[clamp(3rem,2rem+3vw,4.75rem)] leading-[0.98] font-[430] tracking-[-0.04em] text-on-inverse" style={{ "--i": 1 }}>
            A little more you. A lot more possible.
          </h2>
          <ul className="enter mt-10 space-y-4 text-[15px] text-on-inverse-muted" style={{ "--i": 2 }}>
            {[
              [Globe2, "Your own website and home-screen app"],
              [CalendarCheck2, "Bookings, payments and QR tickets in one place"],
              [Users, "Invite your team and choose what they can do"],
            ].map(([Icon, label]) => (
              <li key={label} className="flex items-center gap-3">
                <span className="grid size-9 place-items-center rounded-full border border-white/15 bg-white/5 text-accent-bright"><Icon size={17} /></span>
                {label}
              </li>
            ))}
          </ul>
        </div>
        <small className="text-[13px] text-on-inverse-muted">Built by Techverse. Made for you.</small>
      </aside>
      <main id="main" className="flex flex-col px-5 py-6 outline-none sm:px-10 lg:px-16">
        <div className="flex items-center justify-between gap-4">
          <Link to={business ? `/p/${business}` : "/"} className="back-link">
            <ArrowLeft size={16} /> Back to the website
          </Link>
          <ThemeToggle compact />
        </div>
        <div className="mx-auto my-auto w-full max-w-[440px] py-12">
          <span className="mb-8 inline-flex lg:hidden"><Brand small /></span>
          <h1 className="font-display text-[clamp(2.25rem,1.8rem+1.6vw,3rem)] leading-[1.02] font-[460] tracking-[-0.035em]">{title}</h1>
          <p className="mt-3 mb-8 text-[15px] text-muted">{subtitle}</p>
          {children}
        </div>
      </main>
    </div>
  );
}
export function LoginPage() {
  const session = useSession(),
    [params] = useSearchParams(),
    navigate = useNavigate(),
    action = useAction();
  const [googleError, setGoogleError] = useState("");
  const business = params.get("business");
  const googleAuthEnabled = Boolean(session.bootstrap?.googleAuthEnabled);
  const googleReturn =
    params.get("return")?.startsWith("/") &&
    !params.get("return")?.startsWith("//")
      ? params.get("return")
      : business
        ? `/dashboard/${encodeURIComponent(business)}`
        : "/workspaces";
  const submit = (e) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    action.run(async () => {
      const r = await api("/api/auth/login", {
        method: "POST",
        body: { email: form.get("email"), password: form.get("password") },
      });
      const currentSession = await session.refresh();
      const target = params.get("return");
      navigate(
        target?.startsWith("/") && !target.startsWith("//")
          ? target
          : r.user.role !== "admin" && !currentSession.memberships.length
            ? "/"
            : business
              ? `/dashboard/${business}`
              : r.user.role === "admin"
                ? "/admin"
                : "/workspaces",
      );
    });
  };
  return (
    <AuthShell
      title="Good to have you back."
      subtitle="Sign in to your business or staff workspace."
      business={business}
    >
      <form onSubmit={submit}>
        <Field label="Email address">
          <input type="email" name="email" autoComplete="username" required />
        </Field>
        <Field label="Password">
          <PasswordInput
            name="password"
            autoComplete="current-password"
            required
          />
        </Field>
        {action.error && (
          <p className="form-error mb-4 rounded-sm bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">
            {action.error}
          </p>
        )}
        <Button
          busy={action.busy}
          variant="primary"
          type="submit"
          className="btn-lg w-full"
        >
          Open my workspace <ArrowRight size={18} />
        </Button>
      </form>
      <div className="my-7 flex items-center gap-4 text-[13px] text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
        <span>Or continue with</span>
      </div>
      <div>
        <button
          className="btn btn-outline btn-lg w-full"
          type="button"
          onClick={() => {
            setGoogleError("");
            if (!googleAuthEnabled) {
              setGoogleError(
                "Google sign-in is not configured yet. Contact your administrator.",
              );
              return;
            }
            const url = new URL("/api/auth/google", window.location.origin);
            url.searchParams.set("return", googleReturn);
            window.location.assign(url);
          }}
        >
          <span className="font-sans text-lg font-bold text-[#4285f4]" aria-hidden="true">
            G
          </span>
          Continue with Google
        </button>
      </div>
      <p className="mt-3 text-center text-[13px] text-muted">
        {params.get("oauth") === "cancelled"
          ? "Google sign-in was cancelled. You can try again."
          : googleAuthEnabled
            ? "Continue securely with your Google account."
            : "Google sign-in is currently unavailable."}
      </p>
      {googleError && (
        <p className="form-error mt-3 rounded-sm bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">
          {googleError}
        </p>
      )}

      {session.bootstrap?.setupRequired && (
        <div className="mt-6 rounded-md border border-line bg-brand-soft px-4 py-3 text-sm text-ink-2 [&_a]:font-semibold [&_a]:text-brand [&_a]:underline">
          First time running Techverse?{" "}
          <Link to="/setup">Set up the administrator account.</Link>
        </div>
      )}
      <p className="mt-8 border-t border-line pt-5 text-[13px] leading-relaxed text-muted">
        Staff members: use the email on your invitation. For account recovery,
        contact your Techverse administrator.
      </p>
    </AuthShell>
  );
}
export function SetupPage() {
  const session = useSession(),
    action = useAction(),
    navigate = useNavigate();
  if (session.bootstrap && !session.bootstrap.setupRequired && !action.busy)
    return (
      <Navigate
        to={session.user?.role === "admin" ? "/admin" : "/login"}
        replace
      />
    );
  const submit = (e) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    action.run(async () => {
      await api("/api/setup", {
        method: "POST",
        body: Object.fromEntries(form),
      });
      await Promise.all([session.refresh(), session.refreshBootstrap()]);
      navigate("/admin");
    });
  };
  return (
    <AuthShell
      title="Let’s set up Techverse."
      subtitle="Create the first administrator account. You’ll also have access to MC Henry’s starting profile."
    >
      <form onSubmit={submit}>
        <Field label="Your name">
          <input name="name" required minLength={2} autoComplete="name" />
        </Field>
        <Field label="Administrator email">
          <input name="email" type="email" required autoComplete="username" />
        </Field>
        <Field label="Create a password" hint="At least 10 characters.">
          <PasswordInput
            name="password"
            required
            minLength={10}
            autoComplete="new-password"
          />
        </Field>
        <Field
          label="Bootstrap code (required on a deployed server)"
          hint="Available in the server’s .data/bootstrap-code.txt. Local setup on this computer does not require it."
        >
          <input name="code" autoComplete="off" />
        </Field>
        {action.error && (
          <p className="form-error" role="alert">
            {action.error}
          </p>
        )}
        <Button
          busy={action.busy}
          type="submit"
          variant="dark"
          className="full"
        >
          Create administrator <ArrowRight size={18} />
        </Button>
      </form>
    </AuthShell>
  );
}
export function InvitePage() {
  const { token } = useParams(),
    remote = useRemote(`/api/invitations/${token}`),
    action = useAction(),
    session = useSession(),
    navigate = useNavigate();
  if (remote.loading) return <Loading />;
  if (remote.error) return <ErrorState error={remote.error} />;
  const d = remote.data;
  const submit = (e) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    action.run(async () => {
      const result = await api(`/api/invitations/${token}/accept`, {
        method: "POST",
        body: Object.fromEntries(form),
      });
      await session.refresh();
      navigate(`/dashboard/${result.business.slug}`);
    });
  };
  return (
    <AuthShell
      title={`You’re invited to ${d.business.name}.`}
      subtitle={`This invitation is for ${d.email}.`}
      business={d.business.slug}
    >
      <Badge>Team invitation</Badge>
      <p className="small">Your access: {d.permissions.join(", ")}.</p>
      {d.requiresLogin && session.user?.email !== d.email ? (
        <Link
          className="btn btn-dark full"
          to={`/login?return=${encodeURIComponent(`/invite/${token}`)}`}
        >
          Sign in to accept <ArrowRight size={17} />
        </Link>
      ) : (
        <form onSubmit={submit}>
          {!d.requiresLogin && (
            <>
              <Field label="Your name">
                <input name="name" required minLength={2} />
              </Field>
              <Field label="Create your password">
                <PasswordInput
                  name="password"
                  required
                  minLength={10}
                  autoComplete="new-password"
                />
              </Field>
            </>
          )}
          {action.error && <p className="form-error">{action.error}</p>}
          <Button
            variant="dark"
            type="submit"
            busy={action.busy}
            className="full"
          >
            Join the workspace <ArrowRight size={17} />
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
export function WorkspacePicker() {
  const session = useSession(),
    action = useAction(),
    [submitted, setSubmitted] = useState(false);
  if (session.loading) return <Loading />;
  if (!session.user)
    return <Navigate to="/login?return=%2Fworkspaces" replace />;
  const submitRequest = (event) => {
    event.preventDefault();
    const message = new FormData(event.currentTarget).get("message");
    action.run(async () => {
      await api("/api/workspace-requests", {
        method: "POST",
        body: { message },
      });
      setSubmitted(true);
    }, "Your message was sent to Techverse");
  };
  const cardClass =
    "group relative flex min-h-[180px] flex-col justify-between overflow-hidden rounded-xl border border-line bg-surface p-6 shadow-sm transition-shadow duration-500 hover:shadow-xl";
  return (
    <div className="min-h-dvh bg-paper [background-image:var(--grain)]">
      <PublicNav />
      <div className="mx-auto w-[min(1040px,calc(100%-40px))] py-14 sm:py-20">
      <p className="eyebrow">Welcome back, {session.user.name.split(" ")[0]}</p>
      <h1 className="font-display text-[clamp(2.5rem,1.8rem+3vw,4.25rem)] leading-[1] font-[440] tracking-[-0.04em]">
        Where are we
        <br />
        making things happen?
      </h1>
      <div className="mt-12 mb-10 grid gap-5 [perspective:1200px] sm:grid-cols-2 lg:grid-cols-3">
        {session.user.role === "admin" && (
          <Tilt as={Link} max={6} to="/admin" className={cardClass}>
            <span className="grid size-12 place-items-center rounded-full bg-accent text-on-accent">
              <Layers3 size={22} />
            </span>
            <span>
              <h2 className="font-display text-2xl font-[500]">Techverse</h2>
              <p className="mt-1 text-sm text-muted">Manage the whole platform.</p>
            </span>
            <ArrowUpRight className="absolute top-6 right-6 text-muted transition-transform duration-500 group-hover:rotate-45 group-hover:text-brand" />
          </Tilt>
        )}
        {session.memberships.map((m) => (
          <Tilt as={Link} max={6} to={`/dashboard/${m.slug}`} key={m.id} className={cardClass}>
            <span className="grid size-12 place-items-center rounded-full bg-brand-soft font-display text-lg font-semibold text-brand">
              {initials(m.name)}
            </span>
            <span>
              <h2 className="font-display text-2xl font-[500]">{m.name}</h2>
              <Badge className="mt-2 capitalize">{m.role}</Badge>
            </span>
            <ArrowUpRight className="absolute top-6 right-6 text-muted transition-transform duration-500 group-hover:rotate-45 group-hover:text-brand" />
          </Tilt>
        ))}
      </div>
      {!session.memberships.length && session.user.role !== "admin" && (
        <Empty title="No workspace access yet">
          Ask the business owner for an invitation, or continue exploring the
          public directory.
        </Empty>
      )}
      {session.user.role !== "admin" && (
        <section className="panel max-w-2xl p-7 sm:p-8">
          <h2>Need a workspace?</h2>
          <p className="-mt-3 mb-6 text-[15px] text-muted">
            Send a message to the Techverse team about the workspace you need.
          </p>
          {submitted ? (
            <p className="info-banner rounded-md bg-success-soft px-4 py-3 text-sm text-success" role="status">
              Your message has been sent. The Techverse team can follow up at{" "}
              <strong>{session.user.email}</strong>.
            </p>
          ) : (
            <form onSubmit={submitRequest}>
              <Field
                label="Tell us what you need"
                hint="Include the type of workspace you want and any useful details."
              >
                <textarea
                  name="message"
                  rows={5}
                  required
                  minLength={10}
                  maxLength={2000}
                  onChange={() => action.setError("")}
                />
              </Field>
              {action.error && (
                <p className="form-error" role="alert">
                  {action.error}
                </p>
              )}
              <Button type="submit" busy={action.busy}>
                Send request <ArrowUpRight size={17} />
              </Button>
            </form>
          )}
        </section>
      )}
      </div>
      <SiteFooter />
    </div>
  );
}
