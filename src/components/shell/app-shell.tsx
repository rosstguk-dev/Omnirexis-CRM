"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useMemo,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { BrandLogo } from "@/components/brand-logo";
import { logoutAction } from "@/lib/actions/auth";
import { markNotificationsRead } from "@/lib/actions/crm";
import { BRAND } from "@/lib/constants";

const NAV = [
  { href: "/", label: "Dashboard", icon: "◈" },
  { href: "/leads", label: "Leads", icon: "◎" },
  { href: "/contacts", label: "Contacts", icon: "◉" },
  { href: "/companies", label: "Companies", icon: "▣" },
  { href: "/deals", label: "Deals", icon: "◆" },
  { href: "/pipeline", label: "Pipeline", icon: "▤" },
  { href: "/tasks", label: "Tasks", icon: "✓" },
  { href: "/calendar", label: "Calendar", icon: "▦" },
  { href: "/communications", label: "Communications", icon: "✉" },
  { href: "/automations", label: "Automations", icon: "⚡" },
  { href: "/reports", label: "Reports", icon: "◔" },
  { href: "/documents", label: "Documents", icon: "☰" },
  { href: "/settings", label: "Settings", icon: "⚙" },
];

const QUICK_ADD = [
  { href: "/leads/new", label: "Lead" },
  { href: "/contacts/new", label: "Contact" },
  { href: "/companies/new", label: "Company" },
  { href: "/deals/new", label: "Deal" },
  { href: "/tasks?new=1", label: "Task" },
  { href: "/calendar?new=1", label: "Meeting" },
  { href: "/communications?new=note", label: "Note" },
  { href: "/documents?new=1", label: "Document" },
];

/** Deployment verification marker for mobile portal nav. */
export const MOBILE_NAV_VERSION = "portal-v2-no-blur";

type UserInfo = {
  name: string;
  email: string;
  role: string;
  orgName: string;
};

type NotificationItem = {
  id: string;
  title: string;
  body: string | null;
  read: boolean;
  href: string | null;
  createdAt: string;
};

function SidebarChrome({
  pathname,
  collapsed,
  showClose,
  showCollapse,
  showDemoNote,
  onNavigate,
  onClose,
  onToggleCollapse,
  id,
  className,
  "data-mobile-nav": dataMobileNav,
}: {
  pathname: string;
  collapsed: boolean;
  showClose: boolean;
  showCollapse: boolean;
  showDemoNote: boolean;
  onNavigate?: () => void;
  onClose?: () => void;
  onToggleCollapse?: () => void;
  id?: string;
  className: string;
  "data-mobile-nav"?: string;
}) {
  return (
    <aside
      id={id}
      className={className}
      data-mobile-nav={dataMobileNav}
      aria-label="Sidebar"
    >
      <div className={`sidebar-brand ${showClose ? "sidebar-brand--with-close" : ""}`}>
        {collapsed ? (
          <Link
            href="/"
            className="mx-auto flex shrink-0 items-center justify-center"
            title={BRAND.name}
            aria-label={BRAND.name}
            onClick={onNavigate}
          >
            <BrandLogo variant="mark" priority />
          </Link>
        ) : (
          <Link
            href="/"
            className="sidebar-brand-link"
            aria-label={BRAND.name}
            onClick={onNavigate}
            title={BRAND.name}
          >
            {/* Official colour pack wordmark (restored pre-tagline-free asset) */}
            <div className="sidebar-brand-logo-wrap">
              <BrandLogo
                variant="full"
                preferSvg
                priority
                className="sidebar-brand-logo !max-w-none !object-center"
              />
            </div>
          </Link>
        )}
        {showClose ? (
          <button
            type="button"
            className="sidebar-brand-close btn btn-ghost"
            onClick={onClose}
            aria-label="Close menu"
          >
            ✕
          </button>
        ) : null}
      </div>

      <nav
        className="scrollbar-thin flex-1 space-y-0.5 overflow-y-auto p-2"
        aria-label="Main"
      >
        {NAV.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-link ${active ? "active" : ""} ${collapsed ? "justify-center px-2" : ""}`}
              title={item.label}
              onClick={onNavigate}
            >
              <span className="w-5 text-center text-xs opacity-80">
                {item.icon}
              </span>
              {!collapsed ? <span>{item.label}</span> : null}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-[var(--border)] p-3">
        {showCollapse ? (
          <button
            type="button"
            className="btn btn-ghost w-full justify-center text-xs"
            onClick={onToggleCollapse}
          >
            {collapsed ? "»" : "« Collapse"}
          </button>
        ) : null}
        {showDemoNote && !collapsed ? (
          <div
            className={`rounded-xl border border-[var(--border)] bg-[#17355D]/80 p-3 text-[0.7rem] leading-relaxed text-slate-300 ${showCollapse ? "mt-2" : ""}`}
          >
            Local demo mode · No live HubSpot, Outlook, Zoom or n8n connections.
          </div>
        ) : null}
      </div>
    </aside>
  );
}

/**
 * Mobile drawer portal root — mounted on document.body so no app layout
 * stacking context (transform/filter/overflow) can trap or blur the drawer.
 * Backdrop has NO backdrop-filter / blur (iOS Safari-safe).
 */
function MobileNavPortal({
  open,
  pathname,
  onClose,
}: {
  open: boolean;
  pathname: string;
  onClose: () => void;
}) {
  if (!open || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <>
      {/*
        Sibling layers only — never nest drawer inside a blurred parent.
        z-index: backdrop 10000, drawer 10001 (explicit CSS, not Tailwind).
      */}
      <button
        type="button"
        className="mobile-nav-backdrop"
        aria-label="Close menu"
        onClick={onClose}
        data-mobile-nav={MOBILE_NAV_VERSION}
      />
      <SidebarChrome
        id="app-sidebar-mobile"
        pathname={pathname}
        collapsed={false}
        showClose
        showCollapse={false}
        showDemoNote
        onNavigate={onClose}
        onClose={onClose}
        className="mobile-nav-drawer"
        data-mobile-nav={MOBILE_NAV_VERSION}
      />
    </>,
    document.body,
  );
}

export function AppShell({
  user,
  notifications,
  children,
}: {
  user: UserInfo;
  notifications: NotificationItem[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<
    { type: string; id: string; title: string; subtitle?: string; href: string }[]
  >([]);
  const [searching, setSearching] = useState(false);
  const [renderedPathname, setRenderedPathname] = useState(pathname);
  const [, startTransition] = useTransition();

  if (renderedPathname !== pathname) {
    setRenderedPathname(pathname);
    setMobileOpen(false);
    setSearchOpen(false);
    setQuickOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
  }

  // Lock background scroll while mobile drawer is open (iOS Safari safe).
  useEffect(() => {
    if (!mobileOpen) return;

    const scrollY = window.scrollY;
    const html = document.documentElement;
    const body = document.body;
    const prev = {
      htmlOverflow: html.style.overflow,
      bodyOverflow: body.style.overflow,
      bodyPosition: body.style.position,
      bodyTop: body.style.top,
      bodyWidth: body.style.width,
      bodyLeft: body.style.left,
      bodyRight: body.style.right,
      bodyTouchAction: body.style.touchAction,
    };

    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    body.style.touchAction = "none";
    body.setAttribute("data-mobile-nav-open", "true");

    return () => {
      html.style.overflow = prev.htmlOverflow;
      body.style.overflow = prev.bodyOverflow;
      body.style.position = prev.bodyPosition;
      body.style.top = prev.bodyTop;
      body.style.width = prev.bodyWidth;
      body.style.left = prev.bodyLeft;
      body.style.right = prev.bodyRight;
      body.style.touchAction = prev.bodyTouchAction;
      body.removeAttribute("data-mobile-nav-open");
      window.scrollTo(0, scrollY);
    };
  }, [mobileOpen]);

  // Escape closes the mobile drawer.
  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  // Guard: never leave portal nodes if component unmounts mid-open.
  useEffect(() => {
    return () => {
      document.body.removeAttribute("data-mobile-nav-open");
    };
  }, []);

  useEffect(() => {
    if (!searchOpen || query.trim().length < 2) {
      return;
    }
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        setResults(data.results ?? []);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 180);
    return () => clearTimeout(t);
  }, [query, searchOpen]);

  const visibleResults =
    searchOpen && query.trim().length >= 2 ? results : [];

  const unread = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );

  const closeMobileNav = () => setMobileOpen(false);

  return (
    <div className="app-bg flex min-h-screen overflow-x-hidden">
      {/*
        Desktop sidebar only — never used as the mobile drawer.
        Mobile menu is portaled to document.body (see MobileNavPortal).
      */}
      <SidebarChrome
        id="app-sidebar"
        pathname={pathname}
        collapsed={collapsed}
        showClose={false}
        showCollapse
        showDemoNote
        onToggleCollapse={() => setCollapsed((v) => !v)}
        className={`hidden lg:flex lg:flex-col border-r border-[var(--border)] bg-[#0D2342] transition-all duration-200 ${
          collapsed ? "w-[76px]" : "w-[250px]"
        }`}
      />

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-[var(--border)] bg-[#0D2342]/85 px-3 py-2.5 backdrop-blur-xl sm:gap-3 sm:px-5">
          <button
            type="button"
            /* .btn sets display:inline-flex; force responsive visibility so it does not win over lg:hidden */
            className="btn btn-ghost !inline-flex lg:!hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            aria-expanded={mobileOpen}
            aria-controls="app-sidebar-mobile"
            data-mobile-nav-trigger={MOBILE_NAV_VERSION}
          >
            ☰
          </button>

          {/* Mobile top bar brand mark */}
          <Link
            href="/"
            className="flex shrink-0 items-center lg:hidden"
            aria-label={BRAND.name}
          >
            <BrandLogo variant="mark" className="!h-8 !w-8" />
          </Link>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-[var(--border)] bg-[#17355D]/70 px-3 py-2 text-left text-sm text-slate-300 transition hover:border-sky-500/40 hover:bg-[#1D4473]/80"
          >
            <span>⌕</span>
            <span className="truncate">Search contacts, deals, tasks…</span>
            <span className="ml-auto hidden rounded-md border border-[var(--border)] px-1.5 py-0.5 text-[0.65rem] text-slate-500 sm:inline">
              ⌘K
            </span>
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setQuickOpen((v) => !v)}
          >
            + Quick add
          </button>

          <button
            type="button"
            className="btn btn-secondary relative"
            onClick={() => {
              setNotifOpen((v) => !v);
              if (unread > 0) {
                startTransition(() => {
                  void markNotificationsRead();
                });
              }
            }}
            aria-label="Notifications"
          >
            🔔
            {unread > 0 ? (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-sky-500 px-1 text-[0.6rem] font-bold text-white">
                {unread}
              </span>
            ) : null}
          </button>

          <button
            type="button"
            className="btn btn-secondary glow-ring"
            onClick={() => setAiOpen(true)}
          >
            ✦ AI
          </button>

          <button
            type="button"
            className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[#17355D]/70 px-2 py-1.5"
            onClick={() => setProfileOpen((v) => !v)}
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-sky-400 text-xs font-bold">
              {user.name
                .split(" ")
                .map((p) => p[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div className="hidden text-left sm:block">
              <div className="text-xs font-semibold text-slate-100">{user.name}</div>
              <div className="text-[0.65rem] capitalize text-slate-500">
                {user.role.replaceAll("_", " ")}
              </div>
            </div>
          </button>
        </header>

        <main className="flex-1 overflow-auto">
          <div className="mx-auto max-w-[1400px] px-3 py-5 sm:px-6 sm:py-7 lg:px-8 animate-in">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile drawer — document.body portal, unmounted when closed */}
      <MobileNavPortal
        open={mobileOpen}
        pathname={pathname}
        onClose={closeMobileNav}
      />

      {/* Quick add */}
      {quickOpen ? (
        <>
          <button className="overlay" onClick={() => setQuickOpen(false)} aria-label="Close" />
          <div className="modal card p-4">
            <div className="mb-3 text-sm font-semibold text-slate-100">Quick add</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {QUICK_ADD.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-xl border border-[var(--border-light)] bg-[#EAF3FB] px-3 py-4 text-center text-sm font-medium text-[#0D2342] transition hover:border-sky-500/40 hover:bg-[#F4F8FC]"
                  onClick={() => setQuickOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        </>
      ) : null}

      {/* Notifications */}
      {notifOpen ? (
        <>
          <button className="overlay" onClick={() => setNotifOpen(false)} aria-label="Close" />
          <div className="fixed right-3 top-16 z-60 w-[min(360px,calc(100vw-1.5rem))] card p-0 overflow-hidden">
            <div className="border-b border-[var(--border)] px-4 py-3 text-sm font-semibold">
              Notifications
            </div>
            <div className="max-h-80 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-slate-500">
                  You&apos;re all caught up.
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`border-b border-[var(--border)] px-4 py-3 ${n.read ? "opacity-70" : ""}`}
                  >
                    <div className="text-sm font-medium text-slate-100">{n.title}</div>
                    {n.body ? (
                      <div className="mt-0.5 text-xs text-slate-400">{n.body}</div>
                    ) : null}
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      ) : null}

      {/* Profile */}
      {profileOpen ? (
        <>
          <button className="overlay" onClick={() => setProfileOpen(false)} aria-label="Close" />
          <div className="fixed right-3 top-16 z-60 w-64 card p-3">
            <div className="px-2 py-2">
              <div className="font-semibold text-slate-100">{user.name}</div>
              <div className="text-xs text-slate-400">{user.email}</div>
              <div className="mt-1 text-xs text-slate-500">{user.orgName}</div>
            </div>
            <Link href="/settings" className="nav-link" onClick={() => setProfileOpen(false)}>
              Settings
            </Link>
            <form action={logoutAction}>
              <button type="submit" className="nav-link w-full text-left text-rose-300">
                Sign out
              </button>
            </form>
          </div>
        </>
      ) : null}

      {/* Search */}
      {searchOpen ? (
        <>
          <button className="overlay" onClick={() => setSearchOpen(false)} aria-label="Close" />
          <div className="modal card p-0 overflow-hidden">
            <div className="border-b border-[var(--border)] p-3">
              <input
                autoFocus
                className="input border-0 bg-transparent text-base shadow-none focus:shadow-none"
                placeholder="Search everything…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <div className="max-h-[50vh] overflow-y-auto p-2">
              {searching ? (
                <div className="px-3 py-6 text-sm text-slate-500">Searching…</div>
              ) : visibleResults.length === 0 ? (
                <div className="px-3 py-6 text-sm text-slate-500">
                  {query.length < 2
                    ? "Type at least 2 characters"
                    : "No matching records"}
                </div>
              ) : (
                visibleResults.map((r) => (
                  <Link
                    key={`${r.type}-${r.id}`}
                    href={r.href}
                    className="flex items-start gap-3 rounded-xl px-3 py-2.5 hover:bg-sky-500/10"
                    onClick={() => setSearchOpen(false)}
                  >
                    <span className="badge mt-0.5 capitalize">{r.type}</span>
                    <div>
                      <div className="text-sm font-medium text-slate-100">{r.title}</div>
                      {r.subtitle ? (
                        <div className="text-xs text-slate-500">{r.subtitle}</div>
                      ) : null}
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>
        </>
      ) : null}

      {/* AI assistant */}
      {aiOpen ? (
        <>
          <button className="overlay" onClick={() => setAiOpen(false)} aria-label="Close" />
          <div className="ai-drawer fixed bottom-0 right-0 top-0 z-60 flex w-full max-w-md flex-col border-l border-[var(--border)] shadow-2xl sm:bottom-3 sm:right-3 sm:top-3 sm:rounded-2xl sm:border">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
              <div>
                <div className="text-sm font-semibold text-slate-50">Omnirexis AI</div>
                <div className="text-[0.65rem] text-sky-300/80">
                  Intelligence, Automated.
                </div>
              </div>
              <button className="btn btn-ghost" onClick={() => setAiOpen(false)}>
                ✕
              </button>
            </div>
            <div className="scrollbar-thin flex-1 space-y-3 overflow-y-auto p-4">
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3 text-sm">
                <div className="text-[0.65rem] font-semibold uppercase tracking-wider text-emerald-300/80">
                  Confirmed CRM data
                </div>
                <p className="mt-1 text-slate-300">
                  Your pipeline, tasks and activity feed are loaded from the local
                  Omnirexis CRM database only.
                </p>
              </div>
              <div className="rounded-xl border border-sky-500/25 bg-sky-500/5 p-3 text-sm">
                <div className="text-[0.65rem] font-semibold uppercase tracking-wider text-sky-300/80">
                  AI recommendation
                </div>
                <p className="mt-1 text-slate-300">
                  Prioritise follow-ups on stalled deals with no next action, and
                  convert high-score leads that already have meetings booked.
                </p>
              </div>
              <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3 text-sm">
                <div className="text-[0.65rem] font-semibold uppercase tracking-wider text-amber-300/80">
                  Estimate
                </div>
                <p className="mt-1 text-slate-300">
                  Expected revenue is probability-weighted pipeline value — not
                  confirmed closed-won revenue.
                </p>
              </div>
              <div className="space-y-2 pt-2">
                {[
                  "Summarise contact history",
                  "Suggest next actions",
                  "Score open leads",
                  "Identify stalled deals",
                  "Draft follow-up email",
                  "Recommend Omnirexis services",
                ].map((action) => (
                  <button
                    key={action}
                    type="button"
                    className="w-full rounded-xl border border-[var(--border)] bg-[#17355D]/70 px-3 py-2.5 text-left text-sm text-slate-100 transition hover:border-sky-500/40 hover:bg-[#1D4473]"
                  >
                    {action}
                    <span className="mt-0.5 block text-[0.65rem] text-slate-500">
                      Ready for AI provider connection — no external model called yet.
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <div className="border-t border-[var(--border)] p-3">
              <input
                className="input"
                placeholder="Ask Omnirexis AI… (UI ready, no live model)"
              />
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
