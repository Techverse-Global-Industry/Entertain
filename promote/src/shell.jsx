import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ChevronRight, LogOut, Menu, X } from "lucide-react";
import { Brand, useCookieConsent } from "./lib";
import { cx, ThemeToggle } from "./ui";

/**
 * The signed-in application frame shared by business workspaces and the
 * Techverse administration: grouped side navigation, a sticky header and a
 * readable content column.
 */
export function AppShell({
  navLabel,
  toggleLabel,
  identity,
  groups,
  breadcrumb,
  headerActions,
  live,
  user,
  onLogout,
  sidebarExtra,
  footerNote,
  className = "",
  style,
  rootProps = {},
  children,
}) {
  const [open, setOpen] = useState(false),
    { pathname } = useLocation(),
    { openCookieSettings } = useCookieConsent();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const key = (event) => event.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [open]);
  return (
    <div className={cx("workspace-shell block min-h-dvh bg-paper text-ink", className)} style={style} {...rootProps}>
      <aside
        className={cx(
          "fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col border-r border-line bg-surface transition-[translate,visibility] duration-300 ease-(--ease-out)",
          open ? "translate-x-0 max-lg:shadow-xl" : "max-lg:invisible max-lg:-translate-x-full",
        )}
      >
        <div className="flex items-center justify-between px-5 pt-5 pb-4">
          <Brand />
          <button className="icon-btn lg:hidden" aria-label="Close navigation" onClick={() => setOpen(false)}>
            <X size={20} />
          </button>
        </div>
        <div className="px-3">{identity}</div>
        <nav aria-label={navLabel} className="mt-4 flex-1 space-y-5 overflow-y-auto px-3 pb-4 [scrollbar-width:thin]">
          {groups.map((group, gi) => (
            <div key={group.label || gi}>
              {group.label && <p className="mb-1.5 px-3 text-xs font-semibold text-muted">{group.label}</p>}
              <ul className="space-y-0.5">
                {group.items.map((item) => (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      aria-current={item.active ? "page" : undefined}
                      className={cx(
                        "group relative flex min-h-10 items-center gap-3 rounded-sm px-3 py-2 text-[14px] transition-colors",
                        item.active
                          ? "bg-brand-soft font-semibold text-brand before:absolute before:top-2 before:bottom-2 before:-left-3 before:w-[3px] before:rounded-r-full before:bg-accent"
                          : "text-ink-2 hover:bg-raised hover:text-ink",
                      )}
                    >
                      <item.icon size={18} className={cx("shrink-0", item.active ? "text-brand" : "text-muted group-hover:text-ink")} />
                      <span className="flex-1 truncate">{item.label}</span>
                      {item.badge}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="space-y-3 border-t border-line p-3">
          {sidebarExtra}
          <div className="flex items-center gap-3 rounded-md px-2 py-1.5">
            <span className="user-avatar">{user.name.slice(0, 1)}</span>
            <span className="min-w-0 flex-1">
              <strong className="block truncate text-sm font-semibold">{user.name}</strong>
              <small className="block truncate text-xs text-muted">{user.email}</small>
            </span>
            <button className="icon-btn size-9" onClick={onLogout} aria-label="Sign out" title="Sign out">
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>
      {open && (
        <button
          className="fixed inset-0 z-40 bg-[rgb(20_14_10/0.45)] backdrop-blur-[2px] lg:hidden"
          aria-label="Close sidebar"
          onClick={() => setOpen(false)}
          style={{ animation: "fade-in 200ms" }}
        />
      )}
      <div className="min-w-0 lg:pl-[272px]">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-line bg-paper/85 px-4 backdrop-blur-xl sm:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <button className="icon-btn lg:hidden" onClick={() => setOpen(true)} aria-label={toggleLabel}>
              <Menu size={22} />
            </button>
            <span className="breadcrumb flex min-w-0 items-center gap-1.5 text-sm text-muted">
              <span className="max-sm:hidden">{breadcrumb[0]}</span>
              <ChevronRight size={14} className="max-sm:hidden" />
              <strong className="truncate font-semibold text-ink">{breadcrumb[1]}</strong>
            </span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-3">
            <span
              className={cx(
                "live-status inline-flex items-center gap-2 rounded-full border border-line px-2.5 py-1 text-xs font-medium whitespace-nowrap max-md:hidden",
                live ? "connected text-success" : "text-warning",
              )}
            >
              <span className={cx("relative size-2 rounded-full bg-current", live && "after:absolute after:inset-0 after:animate-ping after:rounded-full after:bg-current after:opacity-60")} />
              {live ? "Live updates" : "Connecting…"}
            </span>
            {headerActions}
            <ThemeToggle compact />
          </div>
        </header>
        <main id="main" className="workspace-content mx-auto outline-none flex min-h-[calc(100dvh-4rem)] w-full max-w-[1440px] flex-col px-4 pt-8 pb-6 sm:px-8 lg:px-10">
          {children}
          <footer className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5 text-[13px] text-muted">
            <span>{footerNote}</span>
            <span className="flex items-center gap-4">
              <button type="button" onClick={openCookieSettings} className="inline-flex min-h-10 items-center underline-offset-4 hover:text-ink hover:underline">
                Cookie settings
              </button>
              <Link to="/" className="inline-flex min-h-10 items-center hover:text-ink">
                Promote by Techverse
              </Link>
            </span>
          </footer>
        </main>
      </div>
    </div>
  );
}

/** Small count pill for navigation items. */
export const NavCount = ({ children, tone = "accent" }) => (
  <b
    className={cx(
      "nav-count grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-xs font-bold",
      tone === "accent" ? "bg-accent text-on-accent" : "bg-danger text-white",
    )}
  >
    {children}
  </b>
);
