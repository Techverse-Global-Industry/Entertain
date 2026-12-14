import React, { useEffect, useRef, useState } from "react";
import {
  Link,
  NavLink,
  Navigate,
  useNavigate,
  useParams,
} from "react-router-dom";
import {
  LayoutDashboard,
  CalendarDays,
  CalendarCheck2,
  Ticket,
  Wallet,
  Users,
  Bell,
  BarChart3,
  Settings2,
  Globe2,
  Sparkles,
  ArrowUpRight,
  ArrowRight,
  Plus,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
  MoreHorizontal,
  LogOut,
  Menu,
  X,
  ExternalLink,
  ShieldCheck,
  ScanLine,
  Camera,
  ClipboardList,
  Upload,
  Copy,
  Download,
  Clock3,
  Mic,
  AlertCircle,
  CreditCard,
  Layers3,
  Radio,
  FileText,
  Trash2,
  Pencil,
  Send,
  LockKeyhole,
  Eye,
  Megaphone,
} from "lucide-react";
import {
  api,
  useSession,
  useToast,
  useRemote,
  useLive,
  useAction,
  Brand,
  Button,
  Field,
  Empty,
  Loading,
  ErrorState,
  Badge,
  Avatar,
  Modal,
  ConfirmAction,
  Stat,
  PageHeading,
  PushButton,
  InstallButton,
  TenantIdentity,
  money,
  date,
  datetime,
  localDate,
} from "./lib";
import { themeStyle } from "../shared/theme.mjs";
import { AppShell, NavCount } from "./shell";
import { useTheme, cx, Reveal, Tilt, PasswordInput } from "./ui";
import { SponsorsPage } from "./sponsors";
import ProfessionalStudio from "./professional-studio";
import EventPlans from "./event-plans";
import ClientDeliveries from "./client-deliveries";
import { hasModule } from "../shared/professions.mjs";
import {
  ProfileEditor,
  ServiceEditor,
  EventEditor,
  AccountsEditor,
  StaffEditor,
  BookingDecision,
  DomainPanel,
  BillingPanel,
} from "./forms";

const isAllowed = (m, p) =>
  m && (["owner", "admin"].includes(m.role) || m.permissions.includes(p));
const NAV_GROUPS = [
  [null, ["overview"]],
  ["Bookings & sales", ["bookings", "calendar", "services", "events", "tours", "scan", "payments"]],
  ["Your craft", ["studio", "music", "plans", "deliveries"]],
  ["Audience & team", ["notifications", "sponsors", "analytics", "staff"]],
];
const NAV = [
  ["studio", "My professional studio", Layers3, "content", null],
  ["music", "Music & audio", Radio, "content", "music", "audio"],
  ["tours", "Tours & departures", Globe2, "events", "tours", "tours"],
  ["plans", "Event plans", ClipboardList, "planning", "planning", "planning"],
  [
    "deliveries",
    "Client deliveries",
    Camera,
    "deliveries",
    "clientDelivery",
    "deliveries",
  ],
  ["overview", "Overview", LayoutDashboard, null, null],
  ["bookings", "Bookings", CalendarCheck2, "bookings", "bookings"],
  ["calendar", "Calendar", CalendarDays, "bookings", "bookings"],
  ["services", "My services", Sparkles, "content", "bookings"],
  ["events", "Events & tickets", Ticket, "events", "events"],
  ["scan", "Ticket check-in", ScanLine, "scan", null],
  ["payments", "Payments", Wallet, "payments", null],
  ["staff", "My team", Users, "staff", "staff"],
  ["sponsors", "Partners & ads", Megaphone, "content", "sponsors"],
  ["notifications", "Notifications", Bell, "notifications", "notifications"],
  ["analytics", "Insights", BarChart3, "analytics", null],
];
export default function Dashboard() {
  const { slug, tab = "overview" } = useParams(),
    session = useSession(),
    navigate = useNavigate(),
    remote = useRemote(session.user ? `/api/business/${slug}/dashboard` : null),
    toast = useToast();
  const live = useLive(remote.data ? slug : null, remote.refresh),
    { mode } = useTheme();
  if (session.loading) return <Loading />;
  if (!session.user) return <Navigate to={`/login?business=${slug}`} replace />;
  if (remote.loading) return <Loading />;
  if (remote.error)
    return <ErrorState error={remote.error} retry={remote.refresh} />;
  if (!remote.data) return <Loading />;
  const d = remote.data,
    b = d.business,
    m = d.membership,
    owner = ["owner", "admin"].includes(m.role),
    pending = d.bookings.filter((b) => b.status === "requested").length;
  const nav = NAV.filter(
    ([, , , p, f, module]) =>
      (!p || isAllowed(m, p)) &&
      (!f || b.features[f]) &&
      (!module || hasModule(b, module, session.bootstrap?.professions)),
  );
  const permitted =
    tab === "profile"
      ? isAllowed(m, "content")
      : ["billing", "domains", "security"].includes(tab)
        ? owner
        : nav.some((n) => n[0] === tab);
  const logout = async () => {
    await api("/api/auth/logout", { method: "POST" });
    await session.refresh();
    navigate(`/p/${slug}`);
  };
  const item = ([id, label, Icon]) => ({
    to: `/dashboard/${slug}/${id}`,
    label,
    icon: Icon,
    active: tab === id,
    badge: id === "bookings" && pending > 0 ? <NavCount>{pending}</NavCount> : null,
  });
  const groups = NAV_GROUPS.map(([label, ids]) => ({
    label,
    items: ids.map((id) => nav.find((n) => n[0] === id)).filter(Boolean).map(item),
  })).filter((group) => group.items.length);
  const settings = [
    isAllowed(m, "content") && ["profile", "Profile & branding", Settings2],
    owner && ["domains", "Website address", Globe2],
    owner && ["billing", "Billing", CreditCard],
    owner && ["security", "Security", LockKeyhole],
  ]
    .filter(Boolean)
    .map(item);
  const billingItem = settings.find((s) => s.to.endsWith("/billing"));
  if (billingItem && b.status === "billing_hold") billingItem.badge = <NavCount tone="danger">!</NavCount>;
  if (session.user.role === "admin")
    settings.push({ to: "/admin", label: "Techverse admin", icon: Layers3, active: false });
  if (settings.length) groups.push({ label: "Settings", items: settings });
  const titles = {
    overview: "Overview",
    profile: "Profile & branding",
    services: "My services",
    events: "Events & tickets",
    scan: "Ticket check-in",
    staff: "My team",
    analytics: "Insights",
    domains: "Website address",
    studio: "My professional studio",
    plans: "Event plans",
    deliveries: "Client deliveries",
    tours: "Tours & departures",
    sponsors: "Partners & ads",
    music: "Music & audio",
  };
  return (
    <AppShell
      navLabel="Business workspace"
      toggleLabel="Open workspace navigation"
      rootProps={{ "data-business-theme": "true", "data-mode": mode }}
      style={themeStyle(b, mode)}
      groups={groups}
      breadcrumb={[b.name, titles[tab] || tab[0].toUpperCase() + tab.slice(1)]}
      live={live}
      user={session.user}
      onLogout={logout}
      footerNote="Made for your next big thing."
      identity={
        <Link
          to="/workspaces"
          className="group flex items-center gap-3 rounded-md border border-line bg-paper p-2.5 transition-colors hover:border-line-strong"
        >
          <Avatar business={b} className="size-10! rounded-[10px]!" />
          <span className="min-w-0 flex-1">
            <strong className="block truncate text-sm font-semibold text-ink">{b.name}</strong>
            <small className="block truncate text-xs text-muted">
              {m.role === "staff" ? "Team workspace" : "Business workspace"}
            </small>
          </span>
          <ChevronDown size={16} className="text-muted transition-transform group-hover:translate-y-0.5" />
        </Link>
      }
      sidebarExtra={<InstallTip business={b} />}
      headerActions={
        <>
          <Link className="btn btn-secondary small-btn max-sm:hidden" to={`/p/${slug}`} target="_blank">
            View my website <ArrowUpRight size={15} />
          </Link>
          <Link className="header-bell icon-btn relative" to={`/dashboard/${slug}/notifications`} aria-label="View notifications">
            <Bell size={19} />
            {d.notices.length > 0 && <span className="absolute top-2 right-2 size-2 rounded-full bg-accent ring-2 ring-paper" />}
          </Link>
        </>
      }
    >
      <TenantIdentity business={b} />
      {b.status !== "active" && (
        <div className="alert-banner">
          <AlertCircle size={19} />
          <span>
            {b.status === "billing_hold"
              ? "Your account is on a billing hold. Existing tickets remain valid. The owner can submit payment proof in Billing."
              : "This account has been suspended by Techverse. Contact your administrator."}
          </span>
          {owner && (
            <Link to={`/dashboard/${slug}/billing`}>
              View billing <ArrowRight size={15} />
            </Link>
          )}
        </div>
      )}
      {!permitted ? (
        <Empty icon={LockKeyhole} title="This page isn’t part of your access">
          Ask the business owner if you need additional permissions.
        </Empty>
      ) : (
        <DashboardContent key={`${slug}-${tab}`} tab={tab} data={d} refresh={remote.refresh} session={session} />
      )}
    </AppShell>
  );
}
/** Invitation to install the app; owners can hide it and the choice is remembered. */
function InstallTip({ business }) {
  const key = `promote.install-tip.v1.${business.id}`;
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(key) === "hidden";
    } catch {
      return false;
    }
  });
  if (hidden) return null;
  const hide = () => {
    setHidden(true);
    try {
      localStorage.setItem(key, "hidden");
    } catch {
      /* Hidden for this visit only. */
    }
  };
  return (
    <div className="relative rounded-md border border-line bg-brand-soft p-3.5 pr-10">
      <button
        type="button"
        onClick={hide}
        className="icon-btn absolute top-1.5 right-1.5 size-8 text-muted"
        aria-label="Hide the install tip"
        title="Hide this tip"
      >
        <X size={15} />
      </button>
      <strong className="flex items-center gap-2 text-[13px] font-semibold text-ink">
        <Sparkles size={15} className="text-brand" /> Your people. Your app.
      </strong>
      <p className="mt-1 mb-2.5 text-xs leading-relaxed text-ink-2">Let your visitors take your brand home with them.</p>
      <InstallButton business={business} compact />
    </div>
  );
}
function DashboardContent({ tab, data: d, refresh, session }) {
  const b = d.business;
  switch (tab) {
    case "studio":
      return <ProfessionalStudio data={d} refresh={refresh} />;
    case "music":
      return (
        <ProfessionalStudio data={d} refresh={refresh} initialTab="audio" />
      );
    case "plans":
      return <EventPlans data={d} />;
    case "deliveries":
      return <ClientDeliveries data={d} />;
    case "tours":
      return <Events data={d} refresh={refresh} kind="tour" />;
    case "overview":
      return <Overview data={d} refresh={refresh} session={session} />;
    case "profile":
      return (
        <>
          <PageHeading
            title="Your profile & branding"
            description="Your story, your look, your own corner of the internet."
          />
          <ProfileEditor business={b} refresh={refresh} />
        </>
      );
    case "services":
      return <Services data={d} refresh={refresh} />;
    case "bookings":
      return <Bookings data={d} refresh={refresh} />;
    case "calendar":
      return <Calendar data={d} refresh={refresh} />;
    case "events":
      return <Events data={d} refresh={refresh} />;
    case "scan":
      return <Scanner data={d} />;
    case "payments":
      return <Payments data={d} refresh={refresh} />;
    case "staff":
      return <Staff data={d} refresh={refresh} />;
    case "notifications":
      return <Notifications data={d} refresh={refresh} />;
    case "sponsors":
      return <SponsorsPage data={d} refresh={refresh} />;
    case "analytics":
      return <Analytics data={d} />;
    case "billing":
      return (
        <>
          <PageHeading
            title="Billing & access"
            description="Your Techverse invoices, payment proofs and account status."
          />
          <BillingPanel data={d} refresh={refresh} />
        </>
      );
    case "domains":
      return (
        <>
          <PageHeading
            title="Your website address"
            description="Manage your platform address and connect a domain you own."
          />
          <DomainPanel data={d} refresh={refresh} />
        </>
      );
    case "security":
      return <Security />;
    default:
      return null;
  }
}
function Overview({ data: d, refresh, session }) {
  const b = d.business,
    m = d.membership,
    stats = d.stats,
    pending = d.bookings.filter((b) => b.status === "requested"),
    owner = ["owner", "admin"].includes(m.role),
    checks = [
      ["Add your story", b.bio?.length >= 20, "profile"],
      ["Set up your services", d.services.length > 0, "services"],
      ["Add receiving accounts", b.paymentAccounts?.length > 0, "payments"],
      ["Publish your website", b.published, "profile"],
    ];
  return (
    <>
      <PageHeading
        meta={date(new Date().toISOString(), { weekday: "long" })}
        title={`Hey ${session.user.name.split(" ")[0]}, let’s make it happen.`}
        description={`Here’s what’s happening in ${b.name}’s world.`}
        action={
          isAllowed(m, "events") && b.features.events ? (
            <Link
              className="btn btn-primary"
              to={`/dashboard/${b.slug}/events?create=1`}
            >
              <Plus size={17} /> Create event
            </Link>
          ) : (
            <Link to={`/p/${b.slug}`} className="btn btn-primary">
              My website <ArrowUpRight size={17} />
            </Link>
          )
        }
      />
      <div className="mb-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <section className="relative grid overflow-hidden rounded-xl border border-line bg-brand-soft sm:grid-cols-[1.25fr_1fr]">
          <div className="relative z-10 flex flex-col justify-center p-7 sm:p-9">
            <h2 className="font-display text-[clamp(1.875rem,1.5rem+1.4vw,2.5rem)] leading-[1.05] font-[460] tracking-[-0.03em] text-ink">
              Great things start with a little more you.
            </h2>
            <p className="mt-3 max-w-[40ch] text-[15px] text-ink-2">Your bookings, your events, your people. All in one place.</p>
            <Link to={`/p/${b.slug}`} target="_blank" className="underlined-link mt-6 self-start">
              Take a look at your space <ArrowUpRight size={17} />
            </Link>
          </div>
          <div className="relative grid min-h-[230px] place-items-center p-6 [perspective:1000px] max-sm:hidden">
            <div aria-hidden="true" className="absolute inset-0 opacity-60" style={{ background: "radial-gradient(circle at 60% 50%, color-mix(in srgb, var(--accent) 40%, transparent), transparent 60%)" }} />
            <Tilt max={10} className="w-[210px] rounded-[22px] border border-line bg-surface p-5 text-center shadow-xl [transform:rotateY(-14deg)_rotateX(6deg)]">
              <Avatar business={b} className="mx-auto mb-3 size-14!" />
              <strong className="block font-display text-xl font-[520] text-ink">{b.name}</strong>
              <span className="mt-0.5 block truncate text-xs text-muted">{b.tagline || "Your own space."}</span>
              <span className={cx("badge mt-4", b.published ? "published" : "draft")}>
                {b.published ? "Profile published" : "Profile in progress"}
              </span>
            </Tilt>
          </div>
        </section>
        <section className="panel mb-0 flex flex-col">
          <div className="panel-heading">
            <div>
              <h2>{owner ? "Make yourself at home" : "Your workspace"}</h2>
              <p>{owner ? "A few steps to your next chapter." : "Built around the work you do."}</p>
            </div>
            {owner && <ProgressRing value={checks.filter((c) => c[1]).length} total={checks.length} />}
          </div>
          {owner ? (
            <ul className="-mx-2 space-y-0.5">
              {checks.map(([label, done, target]) => (
                <li key={label}>
                  <Link
                    to={`/dashboard/${b.slug}/${target}`}
                    className="group flex min-h-11 items-center gap-3 rounded-sm px-2 py-2 transition-colors hover:bg-raised"
                  >
                    <span
                      className={cx(
                        "grid size-6 shrink-0 place-items-center rounded-full border transition-colors",
                        done ? "border-success bg-success text-surface" : "border-line-strong text-transparent group-hover:border-brand",
                      )}
                    >
                      <Check size={13} strokeWidth={3} />
                    </span>
                    <strong className={cx("flex-1 text-sm font-medium", done ? "text-muted line-through decoration-line-strong" : "text-ink")}>{label}</strong>
                    {!done && <ArrowUpRight size={15} className="text-muted transition-transform group-hover:rotate-45 group-hover:text-brand" />}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Need a different tool or event? Ask your account owner to update your permissions.</p>
          )}
        </section>
      </div>
      {stats ? (
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat label="Booking requests" value={stats.bookings} icon={CalendarCheck2} detail={`${pending.length} waiting for a response`} />
          <Stat label="Tickets issued" value={stats.tickets} icon={Ticket} detail="Confirmed admission tickets" />
          <Stat label="Event subscribers" value={stats.subscribers} icon={Bell} detail="Subscribed audience devices" />
          <Stat label="Active app devices" value={stats.activeAppDevices} icon={SmartphoneIcon} detail="Opened your app in the last 30 days" />
        </div>
      ) : (
        <div className="info-banner mb-6 flex items-center gap-3">
          <ShieldCheck size={19} /> You’re signed in to {b.name}’s team workspace. Your available tools are in the sidebar.
        </div>
      )}
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>{isAllowed(m, "bookings") ? "Your next opportunities" : "Your upcoming events"}</h2>
              <p>A little attention goes a long way.</p>
            </div>
            {isAllowed(m, "bookings") && (
              <Link to={`/dashboard/${b.slug}/bookings`} className="text-link">
                View all <ArrowRight size={15} />
              </Link>
            )}
          </div>
          {isAllowed(m, "bookings") ? (
            pending.length ? (
              <ul className="divide-y divide-line">
                {pending.slice(0, 4).map((row) => (
                  <li key={row.id}>
                    <Link
                      to={`/dashboard/${b.slug}/bookings`}
                      className="group -mx-3 flex items-center gap-4 rounded-sm px-3 py-3.5 transition-colors hover:bg-sunken"
                    >
                      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
                        <CalendarCheck2 size={18} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <strong className="block truncate text-[15px] font-semibold text-ink">{row.name}</strong>
                        <span className="block truncate text-[13px] text-muted">
                          {row.serviceTitle} · {date(row.starts_at)}
                        </span>
                      </div>
                      <Badge status="requested">New enquiry</Badge>
                      <ArrowUpRight size={17} className="text-muted transition-transform group-hover:rotate-45 group-hover:text-brand max-sm:hidden" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty icon={CalendarCheck2} title="Your next enquiry starts here" action={<ShareButton slug={b.slug} />}>
                Share your website so people can explore your services and request a date.
              </Empty>
            )
          ) : d.events.length ? (
            <ul className="divide-y divide-line">
              {d.events.slice(0, 4).map((e) => (
                <li key={e.id}>
                  <Link to={`/dashboard/${b.slug}/scan`} className="group -mx-3 flex items-center gap-4 rounded-sm px-3 py-3.5 hover:bg-sunken">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
                      <Ticket size={18} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <strong className="block truncate text-[15px] font-semibold">{e.title}</strong>
                      <span className="text-[13px] text-muted">{datetime(e.startsAt)}</span>
                    </div>
                    <ArrowUpRight size={17} className="text-muted" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty icon={Ticket} title="Ready for the next event">
              Your assigned events will appear here.
            </Empty>
          )}
        </section>
        <div className="flex flex-col gap-6">
          <section className="panel mb-0">
            <div className="panel-heading">
              <div>
                <h2>Happening in your space</h2>
                <p>The latest moves, in real time.</p>
              </div>
              <Radio size={18} />
            </div>
            <ol className="relative space-y-5 before:absolute before:top-2 before:bottom-2 before:left-[5px] before:w-px before:bg-line">
              {d.notices.slice(0, 4).map((n) => (
                <li key={n.id} className="relative flex gap-4 pl-6">
                  <span className="absolute top-1.5 left-0 size-[11px] rounded-full border-2 border-surface bg-accent" />
                  <div className="min-w-0 flex-1">
                    <strong className="block text-sm font-semibold text-ink">{n.title}</strong>
                    <p className="text-[13px] leading-normal text-muted">{n.body}</p>
                  </div>
                  <small className="shrink-0 text-xs text-muted">{date(n.created_at)}</small>
                </li>
              ))}
              {!d.notices.length && <p className="pl-6 text-sm text-muted">New bookings, payments and event updates will appear here.</p>}
            </ol>
          </section>
          <section className="relative overflow-hidden rounded-xl bg-inverse p-7 text-on-inverse [background-image:var(--grain)]">
            <div aria-hidden="true" className="absolute -right-20 -bottom-24 size-64 rounded-full opacity-50 blur-3xl" style={{ background: "radial-gradient(closest-side, var(--accent), transparent)" }} />
            <h3 className="relative font-display text-[1.75rem] leading-[1.08] font-[460] tracking-[-0.025em] text-on-inverse">
              Your next booking might be one link away.
            </h3>
            <p className="relative mt-2 mb-5 text-sm text-on-inverse-muted">Put your website in your bio and share it with your audience.</p>
            <div className="relative">
              <ShareButton slug={b.slug} />
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
function ProgressRing({ value, total }) {
  const r = 20,
    length = 2 * Math.PI * r,
    done = total ? value / total : 0;
  return (
    <span className="relative grid size-14 shrink-0 place-items-center" role="img" aria-label={`${value} of ${total} steps complete`}>
      <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90">
        <circle cx="24" cy="24" r={r} fill="none" strokeWidth="4" className="stroke-raised" />
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
          className="stroke-accent transition-[stroke-dashoffset] duration-1000 ease-(--ease-out)"
          strokeDasharray={length}
          strokeDashoffset={length * (1 - done)}
        />
      </svg>
      <span className="text-[13px] font-bold text-ink tabular-nums">
        {value}/{total}
      </span>
    </span>
  );
}
function SmartphoneIcon(props) {
  return <Globe2 {...props} />;
}
function ShareButton({ slug }) {
  const toast = useToast();
  return (
    <Button
      variant="primary"
      icon={<Copy size={16} />}
      onClick={async () => {
        await navigator.clipboard.writeText(
          `${window.location.origin}/p/${slug}`,
        );
        toast("Website link copied");
      }}
    >
      Copy my website link
    </Button>
  );
}
function Services({ data: d, refresh }) {
  const [edit, setEdit] = useState(null),
    [creating, setCreating] = useState(false);
  const close = () => {
    setEdit(null);
    setCreating(false);
  };
  return (
    <>
      <PageHeading
        title="Your services"
        description="Give people a clear way to book what you do best."
        action={
          <Button onClick={() => setCreating(true)} icon={<Plus size={17} />}>
            Add service
          </Button>
        }
      />
      <div className="workspace-service-grid">
        {d.services.map((s) => (
          <article className="panel workspace-service" key={s.id}>
            <div className="row-between">
              <span className="service-icon">
                <Sparkles size={24} />
              </span>
              <Badge status={s.active ? "active" : "draft"}>
                {s.active ? "Available" : "Hidden"}
              </Badge>
            </div>
            <h2>{s.title}</h2>
            <p>{s.description}</p>
            <div className="service-meta">
              <span>
                <Clock3 size={15} />
                {s.duration} hours
              </span>
              <span>{s.questions.length} custom questions</span>
            </div>
            <div className="row-between">
              <strong>
                {s.priceMode === "quote"
                  ? "Request a quote"
                  : money(s.price, s.currency)}
              </strong>
              <Button
                variant="secondary"
                onClick={() => setEdit(s)}
                icon={<Pencil size={15} />}
              >
                Edit service
              </Button>
            </div>
          </article>
        ))}
        {!d.services.length && (
          <Empty
            icon={Sparkles}
            title="What do you do best?"
            action={
              <Button onClick={() => setCreating(true)}>
                Create your first service
              </Button>
            }
          >
            Add a service, describe the experience and choose the questions your
            customers answer.
          </Empty>
        )}
      </div>
      {(edit || creating) && (
        <Modal
          title={edit ? "Edit service" : "Create a service"}
          wide
          onClose={close}
        >
          <ServiceEditor
            service={edit}
            business={d.business}
            slug={d.business.slug}
            onDone={() => {
              close();
              refresh();
            }}
          />
        </Modal>
      )}
    </>
  );
}
function Bookings({ data: d, refresh }) {
  const [filter, setFilter] = useState("all"),
    [query, setQuery] = useState(""),
    [selected, setSelected] = useState(null);
  const rows = d.bookings.filter(
    (b) =>
      (filter === "all" || b.status === filter) &&
      `${b.name} ${b.serviceTitle} ${b.email}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <>
      <PageHeading
        title="Bookings"
        description="From the first enquiry to a confirmed date."
        action={
          <a
            className="btn btn-secondary"
            href={`/api/business/${d.business.slug}/export/bookings`}
          >
            <Download size={16} /> Export CSV
          </a>
        }
      />
      <div className="panel">
        <div className="table-toolbar">
          <div className="filter-chips">
            {[
              ["all", "All requests"],
              ["requested", "New"],
              ["awaiting_payment", "Awaiting payment"],
              ["awaiting_review", "Payment review"],
              ["confirmed", "Confirmed"],
            ].map(([v, l]) => (
              <button
                key={v}
                className={filter === v ? "selected" : ""}
                onClick={() => setFilter(v)}
              >
                {l}
              </button>
            ))}
          </div>
          <label className="search-field">
            <Search size={16} />
            <input
              aria-label="Search bookings"
              placeholder="Search enquiries…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        </div>
        {rows.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Experience</th>
                  <th>Requested date</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <strong>{b.name}</strong>
                      <small>{b.email}</small>
                    </td>
                    <td>{b.serviceTitle}</td>
                    <td>{datetime(b.starts_at)}</td>
                    <td>
                      {b.amount === null
                        ? "To be quoted"
                        : money(b.amount, b.currency)}
                    </td>
                    <td>
                      <Badge status={b.status} />
                    </td>
                    <td>
                      <Button
                        variant="secondary"
                        onClick={() => setSelected(b)}
                      >
                        View request <ArrowUpRight size={14} />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            icon={CalendarCheck2}
            title="No booking requests here yet"
            action={<ShareButton slug={d.business.slug} />}
          >
            Requests matching this view will appear here. Share your website so people can find your services.
          </Empty>
        )}
      </div>
      {selected && (
        <Modal title="Booking request" onClose={() => setSelected(null)}>
          {["requested", "awaiting_payment", "confirmed"].includes(
            selected.status,
          ) ? (
            <BookingDecision
              booking={selected}
              slug={d.business.slug}
              onDone={() => {
                setSelected(null);
                refresh();
              }}
            />
          ) : (
            <div className="modal-body">
              <Badge status={selected.status} />
              <h3>
                {selected.name} · {selected.serviceTitle}
              </h3>
              <p>{datetime(selected.starts_at)}</p>
              <p>
                {selected.status === "awaiting_review"
                  ? "Review the payment in Payments before taking another action."
                  : selected.response || "This request is closed."}
              </p>
              <dl className="answers-list">
                {Object.entries(selected.answers || {}).map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{String(v)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
function Calendar({ data: d, refresh }) {
  const [month, setMonth] = useState(
      () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    ),
    [modal, setModal] = useState(false),
    action = useAction();
  const b = d.business,
    first = new Date(month),
    offset = (first.getDay() + 6) % 7,
    days = Array.from(
      { length: 42 },
      (_, i) => new Date(first.getFullYear(), first.getMonth(), i - offset + 1),
    );
  const accepted = d.bookings.filter((r) =>
    ["confirmed", "awaiting_payment", "awaiting_review"].includes(r.status),
  );
  const departures = d.events.filter(
    (event) => event.kind === "tour" && event.published && !event.cancelled,
  );
  const block = (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    action.run(async () => {
      await api(`/api/business/${b.slug}/calendar`, {
        method: "PUT",
        body: {
          blocks: [
            ...(b.blocks || []),
            {
              id: crypto.randomUUID(),
              start: new Date(f.get("start")).toISOString(),
              end: new Date(f.get("end")).toISOString(),
              label: f.get("label"),
            },
          ],
        },
      });
      setModal(false);
      await refresh();
    }, "Time blocked");
  };
  return (
    <>
      <PageHeading
        title="Your calendar"
        description="Accepted dates and time you’ve set aside. Times are shown in your device’s time zone."
        action={
          <Button onClick={() => setModal(true)} icon={<Plus size={17} />}>
            Block time
          </Button>
        }
      />
      <div className="panel calendar-panel">
        <div className="calendar-toolbar">
          <h2>
            {month.toLocaleDateString("en-GB", {
              month: "long",
              year: "numeric",
            })}
          </h2>
          <div>
            <button
              className="icon-btn"
              aria-label="Previous month"
              onClick={() =>
                setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))
              }
            >
              <ChevronLeft />
            </button>
            <button
              className="btn btn-secondary"
              onClick={() =>
                setMonth(
                  new Date(new Date().getFullYear(), new Date().getMonth(), 1),
                )
              }
            >
              Today
            </button>
            <button
              className="icon-btn"
              aria-label="Next month"
              onClick={() =>
                setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))
              }
            >
              <ChevronRight />
            </button>
          </div>
        </div>
        <div className="calendar-grid">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
            <div className="calendar-weekday" key={day}>
              {day}
            </div>
          ))}
          {days.map((day) => {
            const bookings = accepted.filter(
                (r) =>
                  new Date(r.starts_at).toDateString() === day.toDateString(),
              ),
              blocks = (b.blocks || []).filter(
                (r) =>
                  new Date(r.start) <=
                    new Date(
                      day.getFullYear(),
                      day.getMonth(),
                      day.getDate(),
                      23,
                      59,
                    ) && new Date(r.end) >= day,
              );
            return (
              <div
                className={`calendar-day ${day.getMonth() !== month.getMonth() ? "outside" : ""} ${day.toDateString() === new Date().toDateString() ? "today" : ""}`}
                key={day.toISOString()}
              >
                <span>{day.getDate()}</span>
                {bookings.map((r) => (
                  <Link
                    key={r.id}
                    to={`/dashboard/${b.slug}/bookings`}
                    title={`${r.name} · ${r.serviceTitle}`}
                  >
                    {r.name}
                  </Link>
                ))}
                {departures
                  .filter(
                    (event) =>
                      new Date(event.startsAt) <=
                        new Date(
                          day.getFullYear(),
                          day.getMonth(),
                          day.getDate(),
                          23,
                          59,
                        ) && new Date(event.endsAt) >= day,
                  )
                  .map((event) => (
                    <Link
                      key={event.id}
                      to={`/dashboard/${b.slug}/tours`}
                      title={event.title}
                    >
                      {event.title}
                    </Link>
                  ))}
                {blocks.map((r) => (
                  <span key={r.id} className="calendar-block">
                    {r.label}
                  </span>
                ))}
              </div>
            );
          })}
        </div>
      </div>
      <section className="panel">
        <h2>Blocked time</h2>
        {b.blocks?.length ? (
          b.blocks.map((block) => (
            <div className="row-between blocked-row" key={block.id}>
              <div>
                <strong>{block.label}</strong>
                <p>
                  {datetime(block.start)} — {datetime(block.end)}
                </p>
              </div>
              <Button
                variant="ghost"
                onClick={() =>
                  action.run(async () => {
                    await api(`/api/business/${b.slug}/calendar`, {
                      method: "PUT",
                      body: {
                        blocks: b.blocks.filter((r) => r.id !== block.id),
                      },
                    });
                    await refresh();
                  }, "Time block removed")
                }
              >
                Remove
              </Button>
            </div>
          ))
        ) : (
          <p className="muted">
            No blocked dates. Add time for travel, personal days or existing
            commitments.
          </p>
        )}
      </section>
      {modal && (
        <Modal title="Block time" onClose={() => setModal(false)}>
          <form className="modal-body" onSubmit={block}>
            <Field label="Label">
              <input
                name="label"
                required
                maxLength={100}
                placeholder="Travel / personal time"
              />
            </Field>
            <Field label="Starts">
              <input name="start" type="datetime-local" required />
            </Field>
            <Field label="Ends">
              <input name="end" type="datetime-local" required />
            </Field>
            <Button type="submit" busy={action.busy}>
              Save time block
            </Button>
          </form>
        </Modal>
      )}
    </>
  );
}
function Events({ data: d, refresh, kind = "event" }) {
  const [edit, setEdit] = useState(null),
    [create, setCreate] = useState(
      () => new URLSearchParams(window.location.search).get("create") === "1",
    ),
    [attendees, setAttendees] = useState(null),
    action = useAction();
  const close = () => {
    setEdit(null);
    setCreate(false);
  };
  return (
    <>
      <PageHeading
        title={kind === "tour" ? "Tours & departures" : "Events & tickets"}
        description={
          kind === "tour"
            ? "Create a route, choose the meeting point and sell or reserve places for each departure."
            : "Free or paid. A few people or a full house. Make it yours."
        }
        action={
          <Button onClick={() => setCreate(true)} icon={<Plus size={17} />}>
            {kind === "tour" ? "Create tour departure" : "Create event"}
          </Button>
        }
      />
      <div className="workspace-event-grid">
        {d.events
          .filter((event) => (event.kind || "event") === kind)
          .map((e) => (
            <article className="panel workspace-event" key={e.id}>
              <div className="workspace-event-image">
                {e.image ? (
                  <img src={e.image} alt={e.title} />
                ) : (
                  <Ticket size={42} />
                )}
                <Badge
                  status={
                    e.cancelled
                      ? "cancelled"
                      : e.published
                        ? "published"
                        : "draft"
                  }
                />
              </div>
              <div className="workspace-event-body">
                <span className="eyebrow">{datetime(e.startsAt)}</span>
                <h2>{e.title}</h2>
                <p>{e.venue}</p>
                <div className="event-numbers">
                  <span>
                    <strong>
                      {d.orders
                        .filter(
                          (o) =>
                            o.event_id === e.id && o.status === "confirmed",
                        )
                        .reduce((s, o) => s + o.quantity, 0)}
                    </strong>
                    confirmed tickets
                  </span>
                  <span>
                    <strong>{e.capacity}</strong>capacity
                  </span>
                  <span>
                    <strong>
                      {e.tiers.every((t) => t.price === 0)
                        ? "Free"
                        : money(
                            Math.min(...e.tiers.map((t) => t.price)),
                            e.currency,
                          )}
                    </strong>
                    entry from
                  </span>
                </div>
                <div className="button-row">
                  <Button
                    variant="secondary"
                    onClick={() => setEdit(e)}
                    icon={<Pencil size={15} />}
                  >
                    Edit event
                  </Button>
                  {isAllowed(d.membership, "scan") && (
                    <Button
                      variant="ghost"
                      onClick={() =>
                        action.run(async () => {
                          const result = await api(
                            `/api/business/${d.business.slug}/events/${e.id}/attendees`,
                          );
                          setAttendees({ title: e.title, ...result });
                        })
                      }
                    >
                      Guest list
                    </Button>
                  )}
                  <Link
                    className="icon-btn"
                    to={`/p/${d.business.slug}/events/${e.id}`}
                    target="_blank"
                    aria-label={`Preview ${e.title}`}
                  >
                    <ArrowUpRight size={19} />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        {!d.events.some((event) => (event.kind || "event") === kind) && (
          <Empty
            icon={Ticket}
            title={
              kind === "tour"
                ? "Your next route starts here"
                : "Your next full house starts here"
            }
            action={
              <Button onClick={() => setCreate(true)}>
                {kind === "tour"
                  ? "Create your first departure"
                  : "Create your first event"}{" "}
                <Plus size={16} />
              </Button>
            }
          >
            Add the details, set your ticket types, and let your people know.
          </Empty>
        )}
      </div>
      {(create || edit) && (
        <Modal
          wide
          title={
            kind === "tour"
              ? edit
                ? "Edit tour departure"
                : "Create a tour departure"
              : edit
                ? "Edit event"
                : "Create an event"
          }
          onClose={close}
        >
          <EventEditor
            kind={kind}
            slug={d.business.slug}
            event={edit}
            onDone={() => {
              close();
              refresh();
            }}
          />
        </Modal>
      )}
      {attendees && (
        <Modal
          title={`Guest list · ${attendees.title}`}
          onClose={() => setAttendees(null)}
        >
          <div className="modal-body">
            {attendees.attendees.length ? (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Guest</th>
                      <th>Ticket</th>
                      <th>Check-in</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attendees.attendees.map((a) => (
                      <tr key={a.id}>
                        <td>{a.name}</td>
                        <td>{a.tier}</td>
                        <td>
                          <Badge
                            status={a.checkedAt ? "checked_in" : "confirmed"}
                          >
                            {a.checkedAt ? "Checked in" : "Not arrived"}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty title="No confirmed guests yet">
                Issued tickets will appear here.
              </Empty>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
function Payments({ data: d, refresh }) {
  const [accounts, setAccounts] = useState(false),
    [selected, setSelected] = useState(null),
    [filter, setFilter] = useState("pending");
  const owner = ["owner", "admin"].includes(d.membership.role);
  return (
    <>
      <PageHeading
        title="Customer payments"
        description="Review the screenshot, check your account, then confirm receipt."
        action={
          owner && (
            <Button
              variant="secondary"
              onClick={() => setAccounts(true)}
              icon={<Settings2 size={16} />}
            >
              Receiving accounts
            </Button>
          )
        }
      />
      {!d.business.paymentAccounts?.length && owner && (
        <div className="info-banner">
          <Wallet size={20} />
          <span>
            Add your MoMo or bank details before accepting a paid booking or
            publishing paid tickets.
          </span>
          <Button variant="secondary" onClick={() => setAccounts(true)}>
            Add account
          </Button>
        </div>
      )}
      <div className="three">
        <Stat
          label="Awaiting review"
          value={d.proofs.filter((p) => p.status === "pending").length}
          icon={Clock3}
          detail="Transfers to verify"
        />
        <Stat
          label="Verified payments"
          value={d.proofs.filter((p) => p.status === "approved").length}
          icon={ShieldCheck}
          detail="Manually confirmed receipts"
        />
        <Stat
          label="Returned for review"
          value={d.proofs.filter((p) => p.status === "rejected").length}
          icon={FileText}
          detail="Proofs requiring resubmission"
        />
      </div>
      <div className="panel">
        <div className="filter-chips">
          {["pending", "approved", "rejected", "all"].map((v) => (
            <button
              key={v}
              className={filter === v ? "selected" : ""}
              onClick={() => setFilter(v)}
            >
              {v === "all" ? "All payments" : v[0].toUpperCase() + v.slice(1)}
            </button>
          ))}
        </div>
        {d.proofs.filter((p) => filter === "all" || p.status === filter)
          .length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>For</th>
                  <th>Amount</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {d.proofs
                  .filter((p) => filter === "all" || p.status === filter)
                  .map((p) => (
                    <tr key={p.id}>
                      <td>
                        <strong>{p.customer || "Customer"}</strong>
                        <small>{p.reference}</small>
                      </td>
                      <td>
                        {p.kind === "booking" ? "Booking" : "Ticket order"}
                      </td>
                      <td>{money(p.amount, p.currency)}</td>
                      <td>{datetime(p.created_at)}</td>
                      <td>
                        <Badge status={p.status} />
                      </td>
                      <td>
                        <Button
                          variant="secondary"
                          onClick={() => setSelected(p)}
                        >
                          View proof <Eye size={15} />
                        </Button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty icon={Wallet} title="Nothing to review here">
            Customer payment screenshots will appear here when submitted.
          </Empty>
        )}
      </div>
      {accounts && (
        <Modal
          title="Receiving accounts"
          wide
          onClose={() => setAccounts(false)}
        >
          <div className="modal-body">
            <AccountsEditor
              accounts={d.business.paymentAccounts}
              endpoint={`/api/business/${d.business.slug}/payment-accounts`}
              onDone={() => {
                setAccounts(false);
                refresh();
              }}
            />
          </div>
        </Modal>
      )}
      {selected && (
        <Modal
          title="Review payment proof"
          wide
          onClose={() => setSelected(null)}
        >
          <PaymentReview
            proof={selected}
            endpoint={`/api/business/${d.business.slug}/proofs/${selected.id}/review`}
            onDone={() => {
              setSelected(null);
              refresh();
            }}
          />
        </Modal>
      )}
    </>
  );
}
export function PaymentReview({ proof: p, endpoint, onDone }) {
  const [checked, setChecked] = useState(false),
    [note, setNote] = useState(""),
    action = useAction();
  const review = (decision) =>
    action.run(
      async () => {
        await api(endpoint, { method: "POST", body: { decision, note } });
        onDone();
      },
      decision === "approve"
        ? "Payment verified"
        : "Proof returned for resubmission",
    );
  return (
    <div className="modal-body proof-review">
      <div className="proof-image">
        <img
          src={`/api/proofs/${p.id}/image`}
          alt="Submitted payment screenshot"
        />
      </div>
      <div>
        <Badge status={p.status} />
        <h2>{money(p.amount, p.currency)}</h2>
        <p>{p.customer || p.business_name}</p>
        <dl>
          <div>
            <dt>Transaction reference</dt>
            <dd>{p.reference}</dd>
          </div>
          <div>
            <dt>Submitted</dt>
            <dd>{datetime(p.created_at)}</dd>
          </div>
        </dl>
        {p.status === "pending" ? (
          <>
            <Field label="Review note / rejection reason">
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={1000}
                placeholder="Explain any issue so the sender can resolve it."
              />
            </Field>
            <label className="check-label verification-check">
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => setChecked(e.target.checked)}
              />
              I checked the receiving account and confirmed this money arrived.
            </label>
            {action.error && <p className="form-error">{action.error}</p>}
            <div className="button-row">
              <Button
                busy={action.busy}
                disabled={!checked}
                onClick={() => review("approve")}
                icon={<ShieldCheck size={17} />}
              >
                Confirm receipt
              </Button>
              <Button
                variant="danger"
                busy={action.busy}
                disabled={note.trim().length < 3}
                onClick={() => review("reject")}
              >
                Reject proof
              </Button>
            </div>
          </>
        ) : (
          <p>{p.note || "This payment has already been reviewed."}</p>
        )}
      </div>
    </div>
  );
}
function Staff({ data: d, refresh }) {
  const [creating, setCreating] = useState(false),
    [edit, setEdit] = useState(null),
    [remove, setRemove] = useState(null),
    action = useAction(),
    owner = ["owner", "admin"].includes(d.membership.role);
  const close = () => {
    setCreating(false);
    setEdit(null);
  };
  return (
    <>
      <PageHeading
        title="Your team"
        description="Invite help. Choose their permissions. Keep control."
        action={
          <Button onClick={() => setCreating(true)} icon={<Plus size={17} />}>
            Invite team member
          </Button>
        }
      />
      <div className="panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Team member</th>
                <th>Role</th>
                <th>Access</th>
                <th>Events</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {d.staff.map((s) => (
                <tr key={s.id}>
                  <td>
                    <strong>{s.name}</strong>
                    <small>{s.email}</small>
                  </td>
                  <td>
                    <Badge>{s.role}</Badge>
                  </td>
                  <td>
                    {s.role === "owner"
                      ? "Full business access"
                      : s.permissions.join(", ")}
                  </td>
                  <td>
                    {s.role === "owner" || !s.eventIds.length
                      ? "All events"
                      : `${s.eventIds.length} selected`}
                  </td>
                  <td>
                    {s.role === "staff" && owner && (
                      <div className="button-row">
                        <button
                          className="icon-btn"
                          aria-label={`Edit ${s.name} permissions`}
                          onClick={() => setEdit(s)}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          className="icon-btn danger"
                          aria-label={`Remove ${s.name}`}
                          onClick={() => setRemove(s)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {d.invitations.length > 0 && (
        <div className="panel">
          <h2>Invitations waiting to be accepted</h2>
          {d.invitations.map((i) => (
            <div className="row-between invitation-row" key={i.id}>
              <div>
                <strong>{i.email}</strong>
                <p>
                  {i.permissions.join(", ")} · expires {date(i.expires_at)}
                </p>
              </div>
              <ConfirmAction
                title="Revoke this invitation?"
                description={`The link sent to ${i.email} will stop working straight away. You can send a new invitation later.`}
                confirmLabel="Revoke invitation"
                onConfirm={() =>
                  action.run(async () => {
                    await api(
                      `/api/business/${d.business.slug}/invitations/${i.id}`,
                      { method: "DELETE" },
                    );
                    await refresh();
                  }, "Invitation revoked")
                }
              >
                Revoke
              </ConfirmAction>
            </div>
          ))}
        </div>
      )}
      <div className="info-banner">
        <ShieldCheck size={22} />
        <p>
          Your staff use your branded app. Ticket scanners can check people in
          without seeing bookings, payments or account settings unless you grant
          those permissions.
        </p>
      </div>
      {(creating || edit) && (
        <Modal
          title={edit ? "Edit team permissions" : "Invite a team member"}
          wide
          onClose={close}
        >
          <StaffEditor
            slug={d.business.slug}
            events={d.events}
            staff={edit}
            onDone={() => {
              close();
              refresh();
            }}
          />
        </Modal>
      )}
      {remove && (
        <Modal title={`Remove ${remove.name}?`} onClose={() => setRemove(null)}>
          <div className="modal-body">
            <p>
              They will lose access to {d.business.name} immediately. Their
              existing app installation will no longer grant access.
            </p>
            <Button
              variant="danger"
              busy={action.busy}
              onClick={() =>
                action.run(async () => {
                  await api(
                    `/api/business/${d.business.slug}/staff/${remove.id}`,
                    { method: "DELETE" },
                  );
                  setRemove(null);
                  await refresh();
                }, "Team access removed")
              }
            >
              Remove access
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
function Notifications({ data: d, refresh }) {
  const [compose, setCompose] = useState(false),
    action = useAction();
  const submit = (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    action.run(async () => {
      const result = await api(
        `/api/business/${d.business.slug}/announcements`,
        {
          method: "POST",
          body: {
            title: f.get("title"),
            body: f.get("body"),
            eventId: f.get("eventId") || undefined,
          },
        },
      );
      setCompose(false);
      await refresh();
      return result;
    }, "Announcement published. Notifications are queued for subscribed devices.");
  };
  return (
    <>
      <PageHeading
        title="Notifications & updates"
        description="New dates, last-minute details and moments worth sharing."
        action={
          <Button onClick={() => setCompose(true)} icon={<Plus size={17} />}>
            Create announcement
          </Button>
        }
      />
      <div className="notification-banner">
        <div>
          <Bell size={27} />
          <h2>Stay in the loop yourself.</h2>
          <p>Enable private alerts for the bookings and work you can manage.</p>
        </div>
        <PushButton business={d.business} privateAlerts />
      </div>
      <div className="panel">
        <h2>Activity & announcements</h2>
        <div className="notification-feed">
          {d.notices.map((n) => (
            <article key={n.id}>
              <span className="notice-icon">
                <Bell size={19} />
              </span>
              <div>
                <div className="row-between">
                  <h3>{n.title}</h3>
                  <Badge>
                    {n.audience === "public"
                      ? "Audience update"
                      : "Private work alert"}
                  </Badge>
                </div>
                <p>{n.body}</p>
                <small>{datetime(n.created_at)}</small>
              </div>
            </article>
          ))}
          {!d.notices.length && (
            <Empty
              icon={Bell}
              title="Your next update starts here"
              action={
                <Button onClick={() => setCompose(true)} icon={<Plus size={17} />}>
                  Create announcement
                </Button>
              }
            >
              Publish an announcement to your Events page and notify subscribed
              devices.
            </Empty>
          )}
        </div>
      </div>
      {compose && (
        <Modal title="Create an announcement" onClose={() => setCompose(false)}>
          <form className="modal-body" onSubmit={submit}>
            <Field label="Title">
              <input
                name="title"
                required
                minLength={3}
                maxLength={100}
                placeholder="A new date just dropped…"
              />
            </Field>
            <Field label="Message">
              <textarea
                name="body"
                required
                minLength={3}
                maxLength={500}
                rows={4}
              />
            </Field>
            <Field label="Link to an event (optional)">
              <select name="eventId">
                <option value="">Events & updates page</option>
                {d.events.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.title}
                  </option>
                ))}
              </select>
            </Field>
            <p className="small muted">
              This appears publicly on your website. Push delivery requires the
              visitor’s permission and a supported device.
            </p>
            <Button type="submit" busy={action.busy} icon={<Send size={17} />}>
              Publish & notify
            </Button>
          </form>
        </Modal>
      )}
    </>
  );
}
function Analytics({ data: d }) {
  const s = d.stats;
  if (!s)
    return (
      <Empty title="Insights aren’t part of your access">
        Ask the owner for analytics permission.
      </Empty>
    );
  return (
    <>
      <PageHeading
        title="Your insights"
        description="Real activity from your website and installed app."
      />
      <div className="stats-grid">
        <Stat
          label="Website visitors"
          value={s.visitors}
          icon={Globe2}
          detail="Observed unique visitor devices"
        />
        <Stat
          label="Observed installs"
          value={s.observedInstalls}
          icon={Download}
          detail="Install signals from supported browsers"
        />
        <Stat
          label="Active app devices"
          value={s.activeAppDevices}
          icon={Radio}
          detail="App opened within the last 30 days"
        />
        <Stat
          label="Audience subscriptions"
          value={s.subscribers}
          icon={Bell}
          detail="Stored notification subscriptions"
        />
      </div>
      <div className="panel">
        <div className="panel-heading">
          <div>
            <h2>Visits over the last 30 days</h2>
            <p>Recorded visits, grouped by day.</p>
          </div>
          <BarChart3 size={22} />
        </div>
        {s.daily.length ? (
          <div className="visits-chart">
            {s.daily.map((v) => (
              <div key={v.date}>
                <span>{v.views}</span>
                <div
                  style={{
                    height: Math.max(
                      8,
                      (v.views / Math.max(...s.daily.map((x) => x.views))) *
                        180,
                    ),
                  }}
                />
                <small>{date(v.date, { year: undefined })}</small>
              </div>
            ))}
          </div>
        ) : (
          <Empty icon={BarChart3} title="Your story is just starting" action={<ShareButton slug={d.business.slug} />}>
            Share your website. Activity will appear here as people visit.
          </Empty>
        )}
      </div>
      <div className="panel">
        <h2>Verified customer receipts</h2>
        <div className="revenue-currencies">
          {s.revenue.length ? (
            s.revenue.map((r) => (
              <div key={r.currency}>
                <span>{r.currency}</span>
                <strong>{money(r.amount, r.currency)}</strong>
              </div>
            ))
          ) : (
            <p className="muted">No verified customer payments yet.</p>
          )}
        </div>
      </div>
      <div className="info-banner">
        <AlertCircle size={20} />
        <p>
          Install counts are observed browser signals, not an exact count of
          apps currently installed. One person may use several devices. A
          notification subscription does not guarantee delivery.
        </p>
      </div>
    </>
  );
}
function Security() {
  const action = useAction();
  const submit = (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    action.run(async () => {
      await api("/api/auth/password", {
        method: "POST",
        body: { current: f.get("current"), password: f.get("password") },
      });
      e.target.reset();
    }, "Password changed. Other sessions have been signed out.");
  };
  return (
    <>
      <PageHeading title="Account security" />
      <form className="panel narrow-panel" onSubmit={submit}>
        <h2>Change your password</h2>
        <Field label="Current password">
          <PasswordInput
            name="current"
            required
            autoComplete="current-password"
          />
        </Field>
        <Field label="New password" hint="At least 10 characters.">
          <PasswordInput
            name="password"
            minLength={10}
            required
            autoComplete="new-password"
          />
        </Field>
        {action.error && <p className="form-error">{action.error}</p>}
        <Button type="submit" busy={action.busy}>
          Update password
        </Button>
      </form>
    </>
  );
}
function Scanner({ data: d }) {
  const video = useRef(null),
    stream = useRef(null),
    canvas = useRef(document.createElement("canvas")),
    frame = useRef(null),
    [camera, setCamera] = useState(false),
    [result, setResult] = useState(null),
    [text, setText] = useState(""),
    [scanError, setScanError] = useState(""),
    action = useAction();
  const stop = () => {
    cancelAnimationFrame(frame.current);
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    setCamera(false);
  };
  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      stream.current?.getTracks().forEach((t) => t.stop());
    },
    [],
  );
  const scan = async (code) => {
    stop();
    setResult(null);
    setScanError("");
    try {
      const r = await api(`/api/business/${d.business.slug}/scan`, {
        method: "POST",
        body: { code },
      });
      setResult(r);
      setText("");
    } catch (e) {
      setScanError(
        e.message +
          (e.data?.checkedAt
            ? ` Checked in at ${datetime(e.data.checkedAt)}.`
            : ""),
      );
    }
  };
  const start = () =>
    action.run(async () => {
      setResult(null);
      setScanError("");
      const media = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      stream.current = media;
      setCamera(true);
      await new Promise((resolve) => setTimeout(resolve, 100));
      video.current.srcObject = media;
      await video.current.play();
      const jsQR = (await import("jsqr")).default;
      let last = 0;
      const tick = (timestamp) => {
        if (!stream.current) return;
        if (timestamp - last > 250 && video.current?.readyState >= 2) {
          last = timestamp;
          const v = video.current,
            c = canvas.current;
          c.width = v.videoWidth;
          c.height = v.videoHeight;
          const context = c.getContext("2d", { willReadFrequently: true });
          context.drawImage(v, 0, 0);
          const pixels = context.getImageData(0, 0, c.width, c.height);
          const code = jsQR(pixels.data, c.width, c.height, {
            inversionAttempts: "dontInvert",
          });
          if (code) {
            void scan(code.data);
            return;
          }
        }
        frame.current = requestAnimationFrame(tick);
      };
      frame.current = requestAnimationFrame(tick);
    });
  const image = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    action.run(async () => {
      const bitmap = await createImageBitmap(file),
        c = canvas.current;
      c.width = bitmap.width;
      c.height = bitmap.height;
      const context = c.getContext("2d", { willReadFrequently: true });
      context.drawImage(bitmap, 0, 0);
      const pixels = context.getImageData(0, 0, c.width, c.height),
        jsQR = (await import("jsqr")).default,
        code = jsQR(pixels.data, c.width, c.height);
      bitmap.close();
      if (!code)
        throw new Error("No QR code found. Try a clearer ticket image.");
      await scan(code.data);
    });
  };
  return (
    <>
      <PageHeading
        title="Ticket check-in"
        description={`You’re checking guests in under ${d.business.name}. Each ticket can be used once.`}
      />
      <div className="scanner-layout">
        <section className="panel scanner-panel">
          <div className={`camera-view ${camera ? "active" : ""}`}>
            <video ref={video} playsInline muted autoPlay />
            {!camera && (
              <div>
                <ScanLine size={64} />
                <h2>Ready when your guests are.</h2>
                <p>Scan a ticket QR code to check someone in.</p>
              </div>
            )}
            {camera && <div className="scan-guide" />}
          </div>
          <div className="button-row">
            {camera ? (
              <Button variant="secondary" onClick={stop}>
                Stop camera
              </Button>
            ) : (
              <Button
                onClick={start}
                busy={action.busy}
                icon={<Camera size={18} />}
              >
                Start camera
              </Button>
            )}
            <label className="btn btn-secondary">
              <Upload size={17} />
              Scan ticket image
              <input type="file" hidden accept="image/*" onChange={image} />
            </label>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              scan(text);
            }}
            className="inline-form"
          >
            <Field label="Or paste the QR text">
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                required
                placeholder="PROMOTE:…"
              />
            </Field>
            <Button variant="secondary" type="submit">
              Check in
            </Button>
          </form>
          {action.error && <p className="form-error">{action.error}</p>}
        </section>
        <section>
          {result ? (
            <div className="scan-result success">
              <CheckCircle2 size={52} />
              <span className="eyebrow">You’re good to go</span>
              <h2>{result.name}</h2>
              <p>{result.event}</p>
              <Badge>{result.tier}</Badge>
              <p>Ticket checked in successfully.</p>
            </div>
          ) : scanError ? (
            <div className="scan-result failed">
              <AlertCircle size={52} />
              <h2>Hold on a moment.</h2>
              <p>{scanError}</p>
            </div>
          ) : (
            <div className="panel scan-instructions">
              <ShieldCheck size={28} />
              <h2>A smooth way in.</h2>
              <ol>
                <li>Open the camera or choose a ticket image.</li>
                <li>Scan the guest’s QR code.</li>
                <li>Wait for the green confirmation.</li>
              </ol>
              <p className="small muted">
                Check-in needs an internet connection so two devices can’t admit
                the same ticket. Your event permissions apply automatically.
              </p>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
