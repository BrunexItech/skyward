"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown, ChevronsLeft, ChevronsRight, LogOut, LucideIcon, Menu, X } from "lucide-react";

export type SidebarItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
  children?: { href: string; label: string }[];
};

const STORAGE_KEY = "sw_sidebar_collapsed";
// Standard across every module (CRM, admin, and anything added later) so the
// shell never changes shape when staff move between them.
const EXPANDED_WIDTH = 236;
const COLLAPSED_WIDTH = 76;
const MOBILE_WIDTH = 260;

/**
 * The sidebar is `position: fixed`, so it never participates in page flow:
 * collapsing it resizes only itself, not the surrounding layout. On
 * screens below `md` it stays off-canvas (a slide-over opened from the
 * mobile top bar) instead of squeezing the page sideways, so the app never
 * visibly shifts or reflows at any breakpoint.
 */
export function AppShell({
  items,
  user,
  onSignOut,
  children,
}: {
  items: SidebarItem[];
  user: { name: string; roleLabel: string };
  onSignOut: () => void;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setCollapsed(window.localStorage.getItem(STORAGE_KEY) === "1");
    setHydrated(true);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      return next;
    });
  };

  const desktopWidth = collapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH;

  return (
    <div
      className="min-h-screen"
      style={{ "--sw-sidebar-w": `${desktopWidth}px` } as React.CSSProperties}
    >
      {/* ---- mobile top bar ---- */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[color:var(--sw-navy)]/95 px-4 py-3 backdrop-blur md:hidden">
        <Image src="/brand/skyward-logo.png" alt="Skyward" width={92} height={36} className="object-contain" />
        <button
          onClick={() => setMobileOpen(true)}
          className="flex size-9 items-center justify-center rounded-lg border border-white/10 text-[color:var(--sw-muted)]"
          aria-label="Open menu"
        >
          <Menu size={18} />
        </button>
      </div>

      {/* ---- mobile backdrop ---- */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-black/60 md:hidden" onClick={() => setMobileOpen(false)} />
      )}

      {/* ---- sidebar: fixed, off-canvas below md, pinned at md+ ---- */}
      <aside
        style={{
          width: MOBILE_WIDTH,
          transition: hydrated ? "width 0.18s ease, transform 0.2s ease" : undefined,
        }}
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-white/10 bg-[color:var(--sw-navy)] px-3 py-5 md:translate-x-0 md:w-[var(--sw-sidebar-w)]! ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className={`mb-6 flex items-center ${collapsed ? "md:justify-center" : "justify-between md:justify-start md:pl-2"}`}>
          <div className={collapsed ? "hidden md:block" : "block"}>
            <Image src="/brand/skyward-logo.png" alt="Skyward" width={108} height={42} className="object-contain" />
          </div>
          <div className={collapsed ? "hidden md:flex" : "hidden"}>
            <Image src="/brand/icon-512.png" alt="Skyward" width={30} height={30} className="rounded-md object-contain" />
          </div>
          <button onClick={() => setMobileOpen(false)} className="flex size-8 items-center justify-center rounded-lg text-[color:var(--sw-muted)] md:hidden">
            <X size={18} />
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto">
          {items.map((item) => {
            const hasChildren = !!item.children?.length;
            const childActive = hasChildren && item.children!.some((c) => pathname === c.href || pathname.startsWith(c.href + "/"));
            const active = pathname === item.href || pathname.startsWith(item.href + "/") || childActive;

            if (!hasChildren) {
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  className={`group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13.5px] font-medium transition-colors ${
                    active ? "bg-white/[0.07] text-[color:var(--sw-text)]" : "text-[color:var(--sw-muted)] hover:bg-white/[0.04] hover:text-[color:var(--sw-text)]"
                  }`}
                >
                  {active && <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-[color:var(--sw-red)]" />}
                  <item.icon size={17} className="shrink-0" />
                  <span className={collapsed ? "truncate md:hidden" : "truncate"}>{item.label}</span>
                  {!!item.badge && (
                    <span
                      className={`flex min-w-[18px] items-center justify-center rounded-full bg-[color:var(--sw-red)] px-1 text-[10px] font-bold text-white ${
                        collapsed ? "md:absolute md:-right-0.5 md:-top-0.5" : "ml-auto"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            }

            return (
              <NavGroup key={item.href} item={item} active={active} childActive={childActive} collapsed={collapsed} pathname={pathname} />
            );
          })}
        </nav>

        <button
          onClick={toggleCollapsed}
          className="mb-2 hidden items-center justify-center gap-2 rounded-lg border border-white/10 py-2 text-[12px] font-medium text-[color:var(--sw-muted)] hover:bg-white/[0.04] hover:text-[color:var(--sw-text)] md:flex"
        >
          {collapsed ? <ChevronsRight size={15} /> : (
            <>
              <ChevronsLeft size={15} /> Collapse
            </>
          )}
        </button>

        <div className={`mb-2 truncate px-2 text-[12px] text-[color:var(--sw-muted)] ${collapsed ? "md:hidden" : ""}`}>
          <div className="truncate font-medium text-[color:var(--sw-text)]">{user.name}</div>
          <div className="truncate text-[11px]">{user.roleLabel}</div>
        </div>

        <button
          onClick={onSignOut}
          title={collapsed ? "Sign out" : undefined}
          className="flex items-center justify-center gap-2 rounded-lg bg-white/[0.04] py-2 text-[12.5px] font-medium text-[color:var(--sw-text)] hover:bg-white/[0.08]"
        >
          <LogOut size={14} />
          <span className={collapsed ? "md:hidden" : ""}>Sign out</span>
        </button>
      </aside>

      {/* ---- main content: full width on mobile, offset by the fixed sidebar at md+ ---- */}
      <main className="min-h-screen min-w-0 overflow-x-hidden p-5 sm:p-7 md:ml-[var(--sw-sidebar-w)] md:p-8">{children}</main>
    </div>
  );
}

/** A sidebar item with sub-modules (e.g. Messaging -> WhatsApp, SMS, Phone
 * Book) — expands in place instead of each submodule needing its own
 * top-level nav slot. Starts expanded whenever a child route is active. */
function NavGroup({
  item, active, childActive, collapsed, pathname,
}: {
  item: SidebarItem; active: boolean; childActive: boolean; collapsed: boolean; pathname: string;
}) {
  const [open, setOpen] = useState(childActive);

  useEffect(() => {
    if (childActive) setOpen(true);
  }, [childActive]);

  if (collapsed) {
    // Collapsed rail: link straight to the first submodule, no nested menu.
    return (
      <Link
        href={item.children![0].href}
        title={item.label}
        className={`group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13.5px] font-medium transition-colors ${
          active ? "bg-white/[0.07] text-[color:var(--sw-text)]" : "text-[color:var(--sw-muted)] hover:bg-white/[0.04] hover:text-[color:var(--sw-text)]"
        }`}
      >
        {active && <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-[color:var(--sw-red)]" />}
        <item.icon size={17} className="shrink-0" />
      </Link>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`group relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13.5px] font-medium transition-colors ${
          active ? "bg-white/[0.07] text-[color:var(--sw-text)]" : "text-[color:var(--sw-muted)] hover:bg-white/[0.04] hover:text-[color:var(--sw-text)]"
        }`}
      >
        {active && <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-[color:var(--sw-red)]" />}
        <item.icon size={17} className="shrink-0" />
        <span className="truncate">{item.label}</span>
        <ChevronDown size={14} className={`ml-auto shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="ml-[1.1rem] mt-0.5 flex flex-col gap-0.5 border-l border-white/10 pl-3.5">
          {item.children!.map((child) => {
            const childIsActive = pathname === child.href || pathname.startsWith(child.href + "/");
            return (
              <Link
                key={child.href}
                href={child.href}
                className={`rounded-lg px-2.5 py-2 text-[12.5px] font-medium transition-colors ${
                  childIsActive ? "text-[color:var(--sw-text)]" : "text-[color:var(--sw-muted)] hover:text-[color:var(--sw-text)]"
                }`}
              >
                {child.label}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
