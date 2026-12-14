"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState, useTransition } from "react";
import {
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  CreditCard,
  FileText,
  Gauge,
  GraduationCap,
  Handshake,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Scissors,
  Search,
  Settings,
  ShieldAlert,
  ShoppingBag,
  UserCircle,
  UserCog,
  Users,
  Wallet,
  Wrench,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n/client";
import { LANGUAGE_LABELS } from "@/i18n";
import { TEMPLATES } from "@/templates";
import { setLanguageAction } from "@/server/actions/preferences";
import { setTemplateAction } from "@/server/actions";
import { logoutAction } from "@/server/actions/auth";
import { switchOrganizationAction } from "@/server/actions/organization";
import {
  type BusinessCategory,
  type Language,
  type StaffRole,
} from "@/domain/models/constants";
import {
  getIndustryConfig,
  type SearchTargetHref,
  type SharedNavHref,
} from "@/domain/models/industry-config";
import type { UserOrganizationOption } from "@/server/context";
import { FloatingAiAssistant } from "@/features/ai/floating-assistant";

const ALL_ROLES: StaffRole[] = ["OWNER", "MANAGER", "STAFF", "RECEPTIONIST", "TECHNICIAN"];

const VERTICAL_HUB_ICONS: Record<BusinessCategory, typeof Wrench> = {
  REPAIR: Wrench,
  HOME_SERVICES: Home,
  SALON: Scissors,
  COACHING: GraduationCap,
  RETAIL: ShoppingBag,
  AGENCY: Briefcase,
};

const NAV: Array<{
  href: SharedNavHref;
  key: string;
  labelOverride?: string;
  icon: typeof LayoutDashboard;
  roles: StaffRole[];
}> = [
  { href: "/dashboard", key: "nav.dashboard", icon: LayoutDashboard, roles: ALL_ROLES },
  { href: "/command-centre", key: "nav.commandCentre", labelOverride: "Owner Command Centre", icon: Gauge, roles: ["OWNER", "MANAGER"] },
  { href: "/work-orders", key: "nav.workOrders", icon: ClipboardList, roles: ALL_ROLES },
  { href: "/customers", key: "nav.customers", icon: Users, roles: ["OWNER", "MANAGER", "STAFF", "RECEPTIONIST"] },
  { href: "/invoices", key: "nav.invoices", icon: FileText, roles: ["OWNER", "MANAGER", "STAFF", "RECEPTIONIST"] },
  { href: "/money-guard", key: "nav.moneyGuard", icon: Wallet, roles: ALL_ROLES },
  { href: "/inventory", key: "nav.inventory", icon: Package, roles: ALL_ROLES },
  { href: "/partners", key: "nav.partners", labelOverride: "Partners & Payables", icon: Handshake, roles: ["OWNER", "MANAGER"] },
  { href: "/early-warnings", key: "nav.earlyWarnings", icon: ShieldAlert, roles: ALL_ROLES },
  { href: "/voice-desk", key: "nav.voiceDesk", icon: Mic, roles: ALL_ROLES },
  { href: "/staff", key: "nav.staff", icon: UserCog, roles: ["OWNER", "MANAGER"] },
  { href: "/reports", key: "nav.reports", icon: BarChart3, roles: ["OWNER", "MANAGER", "STAFF"] },
  { href: "/billing", key: "nav.billing", labelOverride: "Subscription & Billing", icon: CreditCard, roles: ["OWNER", "MANAGER"] },
  { href: "/settings", key: "nav.settings", icon: Settings, roles: ["OWNER", "MANAGER"] },
];

const BREADCRUMB_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  "command-centre": "Owner Command Centre",
  "work-orders": "Jobs & Work Orders",
  new: "New",
  edit: "Edit",
  passport: "Audit Passport",
  receipt: "Printable Receipt",
  customers: "Customers",
  invoices: "Invoices & Billing",
  "money-guard": "MoneyGuard Payments",
  ledger: "Payment Ledger",
  settlements: "Cash Settlements",
  inventory: "Inventory & Stock",
  partners: "Partners & Payables",
  "early-warnings": "Alerts & Exceptions",
  "voice-desk": "Voice & Message Assistant",
  staff: "Employees & Technicians",
  reports: "Reports & Analytics",
  billing: "Subscription & Billing",
  settings: "Workspace Settings",
  profile: "User Profile",
  workspaces: "Workspaces",
  verticals: "Industry Suites",
  repair: "Mobile & Laptop Repair",
  "home-services": "RO, AC & Home Services",
  salon: "Salons & Beauty Studios",
  coaching: "Coaching & Training",
  retail: "Retail & Wholesale POS",
  agency: "Agencies & Studios",
};

export interface NotificationAlertItem {
  id: string;
  type: string;
  severity: string;
  description: string;
  workOrderId: string | null;
  ticketNumber: string | null;
}

interface Props {
  businessName: string;
  ownerName: string;
  template: string;
  businessCategory?: string;
  language: Language;
  openAlerts: number;
  alertItems?: NotificationAlertItem[];
  userRole: StaffRole;
  activeOrganizationId: string;
  organizations: UserOrganizationOption[];
  isAuthEnabled: boolean;
  children: React.ReactNode;
}

export function AppShell({
  businessName,
  ownerName,
  template,
  businessCategory = "REPAIR",
  language,
  openAlerts,
  alertItems = [],
  userRole,
  activeOrganizationId,
  organizations,
  isAuthEnabled,
  children,
}: Props) {
  const t = useT();
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const industryConfig = getIndustryConfig(businessCategory);
  const activeCategory = industryConfig.category;
  const [searchQuery, setSearchQuery] = useState("");
  const [searchTarget, setSearchTarget] = useState<SearchTargetHref>(
    industryConfig.searchTargets[0]?.value ?? "/customers",
  );
  const [, startTransition] = useTransition();

  const canManageSettings = userRole === "OWNER" || userRole === "MANAGER";
  const visibleNav = NAV.filter(
    (item) =>
      item.roles.includes(userRole) &&
      industryConfig.visibleNavHrefs.includes(item.href),
  );
  const activeTemplateLabel = (TEMPLATES as Record<string, { label: string } | undefined>)[template]?.label ?? template;
  const activeHubIcon = VERTICAL_HUB_ICONS[activeCategory];
  const resolvedSearchTarget = industryConfig.searchTargets.some((t) => t.value === searchTarget)
    ? searchTarget
    : (industryConfig.searchTargets[0]?.value ?? "/customers");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCollapsed(localStorage.getItem("bf.sidebar") === "collapsed");
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMobileOpen(false);
    setNotifOpen(false);
    setUserMenuOpen(false);
  }, [pathname]);

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      router.push(resolvedSearchTarget);
      return;
    }
    router.push(`${resolvedSearchTarget}?q=${encodeURIComponent(q)}`);
  };

  const segments = pathname.split("/").filter(Boolean);
  const breadcrumbs = segments.map((seg, idx) => {
    const href = "/" + segments.slice(0, idx + 1).join("/");
    const label = BREADCRUMB_LABELS[seg] ?? (seg.length > 16 ? `${seg.slice(0, 8)}…` : seg.toUpperCase());
    return { href, label, isLast: idx === segments.length - 1 };
  });

  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem("bf.sidebar", next ? "collapsed" : "expanded");
  };

  const sidebar = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center gap-2.5 border-b border-[#E6E4DD] px-4 py-4">
        <Link
          href="/dashboard"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-brand-600 text-xs font-bold tracking-wider text-white"
          aria-label="BizFlow Dashboard"
        >
          BF
        </Link>
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between">
              <Link href="/dashboard" className="text-base font-semibold leading-tight text-[#141413]">
                BizFlow
              </Link>
              <Link href="/" className="text-[11px] font-medium text-[#6E6C65] hover:text-[#141413]">
                Site ↗
              </Link>
            </div>
            <p className="truncate text-xs text-[#6E6C65]" data-testid="business-name">
              {businessName}
            </p>
          </div>
        )}
      </div>

      {!collapsed && isAuthEnabled && organizations.length > 0 && (
        <div className="border-b border-[#E6E4DD] px-4 py-3">
          <div className="mb-1 flex items-center justify-between">
            <label htmlFor="org-select" className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6C65]">
              Workspace
            </label>
            <div className="flex items-center gap-2">
              <Link href="/workspaces" className="text-[11px] font-medium text-[#6E6C65] hover:text-[#141413]">
                All
              </Link>
              <Link
                href="/onboarding"
                className="inline-flex items-center gap-0.5 text-[11px] font-medium text-brand-600 hover:underline"
              >
                <Plus size={12} /> New
              </Link>
            </div>
          </div>
          <select
            id="org-select"
            value={activeOrganizationId}
            onChange={(e) =>
              startTransition(async () => {
                await switchOrganizationAction(e.target.value);
                router.refresh();
              })
            }
            className="min-h-9 w-full rounded-md border border-[#CFCBC0] bg-white px-2 text-sm text-[#141413]"
          >
            {organizations.map((o) => (
              <option key={o.organizationId} value={o.organizationId}>
                {o.name} ({o.role})
              </option>
            ))}
          </select>
        </div>
      )}

      {!collapsed && (
        <div className="space-y-2.5 border-b border-[#E6E4DD] px-4 py-3">
          <div>
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-[#6E6C65]">
              Business Type
            </p>
            <div
              className="rounded-md border border-[#E6E4DD] bg-[#FAF8F5] px-2.5 py-1.5 text-xs font-semibold text-[#1B4332]"
              data-testid="active-business-category"
            >
              {industryConfig.label}
            </div>
          </div>

          {(activeCategory === "REPAIR" || activeCategory === "HOME_SERVICES") && (
            <div>
              <label
                htmlFor="template-select"
                className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#6E6C65]"
              >
                {t("sidebar.template")}
              </label>
              {canManageSettings ? (
                <select
                  id="template-select"
                  value={template}
                  onChange={(e) =>
                    startTransition(async () => {
                      await setTemplateAction(e.target.value);
                      router.refresh();
                    })
                  }
                  className="min-h-8 w-full rounded-md border border-[#CFCBC0] bg-white px-2 text-xs text-[#141413]"
                >
                  {Object.values(TEMPLATES).map((tp) => (
                    <option key={tp.id} value={tp.id}>
                      {tp.label}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="rounded-md border border-[#E6E4DD] bg-[#FAF8F5] px-2.5 py-1.5 text-xs font-medium text-[#3D3C38]">
                  {activeTemplateLabel}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <nav aria-label="Main" className="flex-1 space-y-0.5 overflow-y-auto px-2 py-3">
        {/* Primary Industry Operations Hub */}
        {(() => {
          const HubIcon = activeHubIcon;
          const isHubActive = pathname === industryConfig.verticalHref;
          return (
            <Link
              href={industryConfig.verticalHref}
              title={industryConfig.hubLabel}
              aria-current={isHubActive ? "page" : undefined}
              className={cn(
                "mb-1.5 flex min-h-10 items-center gap-3 rounded-md border px-3 text-sm font-semibold transition-colors",
                isHubActive
                  ? "border-[#1B4332] bg-[#1B4332] text-white"
                  : "border-[#E6E4DD] bg-[#FAF8F5] text-[#1B4332] hover:bg-[#E8F0EC]",
              )}
            >
              <HubIcon size={18} strokeWidth={1.75} aria-hidden />
              {!collapsed && <span className="flex-1 truncate">{industryConfig.hubLabel}</span>}
            </Link>
          );
        })()}

        {visibleNav.map(({ href, key, labelOverride, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          const navLabel = industryConfig.navLabelOverrides[href] ?? labelOverride ?? t(key);
          return (
            <Link
              key={href}
              href={href}
              title={navLabel}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors",
                active
                  ? "bg-brand-50 text-brand-700 font-semibold"
                  : "text-[#3D3C38] hover:bg-[#F3F1EC] hover:text-[#141413]",
              )}
            >
              <Icon size={18} strokeWidth={1.75} aria-hidden />
              {!collapsed && <span className="flex-1">{navLabel}</span>}
              {!collapsed && href === "/early-warnings" && openAlerts > 0 && (
                <span
                  className="rounded-full bg-[#991B1B] px-2 py-0.5 text-xs font-semibold text-white tabular-nums"
                  data-testid="alert-count"
                >
                  {openAlerts}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-[#E6E4DD] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <Link
            href="/profile"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-900"
            title="Account & Profile"
          >
            {ownerName.slice(0, 1).toUpperCase()}
          </Link>
          {!collapsed && (
            <Link href="/profile" className="min-w-0 flex-1 hover:underline">
              <p className="truncate text-sm font-medium text-[#141413]">{ownerName}</p>
              <p className="text-xs text-[#6E6C65]">{isAuthEnabled ? `Role: ${userRole}` : t("sidebar.demoUser")}</p>
            </Link>
          )}
          {!collapsed && isAuthEnabled && (
            <form action={logoutAction}>
              <button
                type="submit"
                title="Sign out"
                aria-label="Sign out"
                className="flex h-8 w-8 items-center justify-center rounded-md text-[#6E6C65] hover:bg-[#F3F1EC] hover:text-[#141413]"
              >
                <LogOut size={16} />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF8F5]">
      <aside
        className={cn(
          "no-print fixed inset-y-0 left-0 z-30 hidden border-r border-[#E6E4DD] lg:block",
          collapsed ? "w-16" : "w-64",
        )}
      >
        {sidebar}
      </aside>

      {mobileOpen && (
        <div className="no-print fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <button
            className="absolute inset-0 bg-[#141413]/40"
            aria-label="Close menu"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-xl">{sidebar}</div>
        </div>
      )}

      <div className={cn(collapsed ? "lg:pl-16" : "lg:pl-64")}>
        <header className="no-print sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-[#E6E4DD] bg-[#FAF8F5]/95 px-3 backdrop-blur sm:px-5">
          <button
            className="flex h-10 w-10 items-center justify-center rounded-md hover:bg-[#F3F1EC] lg:hidden"
            aria-label="Open menu"
            onClick={() => setMobileOpen(true)}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <button
            className="hidden h-10 w-10 items-center justify-center rounded-md hover:bg-[#F3F1EC] lg:flex"
            aria-label="Toggle sidebar"
            onClick={toggle}
          >
            {collapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
          </button>

          {/* Breadcrumb Navigation */}
          <nav aria-label="Breadcrumb" className="hidden items-center gap-1 text-xs md:flex">
            <Link href="/dashboard" className="font-medium text-[#6E6C65] hover:text-[#141413]">
              {businessName}
            </Link>
            {breadcrumbs.map((bc) => (
              <span key={bc.href} className="inline-flex items-center gap-1">
                <ChevronRight size={13} className="text-[#9E9B92]" />
                {bc.isLast ? (
                  <span className="font-semibold text-[#141413]" aria-current="page">
                    {bc.label}
                  </span>
                ) : (
                  <Link href={bc.href} className="font-medium text-[#6E6C65] hover:text-[#141413]">
                    {bc.label}
                  </Link>
                )}
              </span>
            ))}
          </nav>

          {/* Global Command Search Bar */}
          <form
            onSubmit={handleGlobalSearch}
            role="search"
            aria-label="Global workspace search"
            className="ml-auto flex max-w-md flex-1 items-center gap-1 rounded-md border border-[#CFCBC0] bg-white px-2 py-1 shadow-2xs"
          >
            <Search size={14} className="shrink-0 text-[#6E6C65]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search jobs, customers, invoices, SKUs..."
              aria-label="Search workspace"
              className="min-w-0 flex-1 bg-transparent text-xs text-[#141413] placeholder:text-[#9E9B92] focus:outline-none"
            />
            <select
              aria-label="Search scope"
              value={resolvedSearchTarget}
              onChange={(e) => setSearchTarget(e.target.value as SearchTargetHref)}
              className="hidden rounded border border-[#E6E4DD] bg-[#FAF8F5] px-1.5 py-0.5 text-[11px] font-medium text-[#3D3C38] sm:inline-block"
            >
              {industryConfig.searchTargets.map((target) => (
                <option key={target.value} value={target.value}>
                  {target.label}
                </option>
              ))}
            </select>
          </form>

          <div className="flex items-center gap-1.5">
            <Link
              href="/workspaces"
              className="hidden h-9 items-center gap-1.5 rounded-md border border-[#CFCBC0] bg-white px-2.5 text-xs font-medium text-[#3D3C38] hover:bg-[#F3F1EC] sm:inline-flex"
              title="Workspaces"
            >
              <Building2 size={14} /> Workspaces
            </Link>
            <label htmlFor="lang-select" className="sr-only">
              {t("header.language")}
            </label>
            <select
              id="lang-select"
              value={language}
              onChange={(e) =>
                startTransition(async () => {
                  await setLanguageAction(e.target.value);
                  router.refresh();
                })
              }
              className="min-h-9 rounded-md border border-[#CFCBC0] bg-white px-2 text-xs font-medium text-[#141413]"
            >
              {(Object.keys(LANGUAGE_LABELS) as Language[]).map((l) => (
                <option key={l} value={l}>
                  {LANGUAGE_LABELS[l]}
                </option>
              ))}
            </select>
            {/* Notification Center Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setUserMenuOpen(false);
                }}
                className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#E6E4DD] bg-white hover:bg-[#F3F1EC]"
                aria-label="Notification Center"
                aria-expanded={notifOpen}
              >
                <Bell size={17} />
                {openAlerts > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#991B1B] px-1 text-[10px] font-bold text-white tabular-nums">
                    {openAlerts}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-[#E6E4DD] bg-white p-3 shadow-xl sm:w-96">
                  <div className="flex items-center justify-between border-b border-[#E6E4DD] pb-2">
                    <span className="text-xs font-bold text-[#141413]">
                      Notification Center ({openAlerts} open)
                    </span>
                    <Link
                      href="/early-warnings"
                      className="text-xs font-semibold text-[#1B4332] hover:underline"
                    >
                      View all alerts →
                    </Link>
                  </div>
                  {alertItems.length === 0 ? (
                    <p className="py-5 text-center text-xs text-[#6E6C65]">
                      Zero open exceptions. All jobs and cash ledgers are healthy.
                    </p>
                  ) : (
                    <ul className="mt-2 max-h-72 divide-y divide-[#F3F1EC] overflow-y-auto text-xs">
                      {alertItems.map((al) => (
                        <li key={al.id} className="py-2">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={cn(
                                "rounded px-1.5 py-0.5 text-[10px] font-bold uppercase",
                                al.severity === "HIGH"
                                  ? "bg-[#FEE2E2] text-[#991B1B]"
                                  : al.severity === "MEDIUM"
                                    ? "bg-[#FEF3C7] text-[#92400E]"
                                    : "bg-[#EFF6FF] text-[#1D4ED8]",
                              )}
                            >
                              {al.severity} · {al.type.replace(/_/g, " ")}
                            </span>
                            {al.workOrderId && al.ticketNumber && (
                              <Link
                                href={`/work-orders/${al.workOrderId}`}
                                className="font-mono font-bold text-[#1B4332] hover:underline"
                              >
                                {al.ticketNumber}
                              </Link>
                            )}
                          </div>
                          <p className="mt-1 line-clamp-2 text-[#3D3C38]">{al.description}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* User Profile Dropdown Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className="flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-[#E6E4DD] bg-white px-2 text-xs font-medium text-[#141413] hover:bg-[#F3F1EC]"
                aria-label="User Profile Menu"
                aria-expanded={userMenuOpen}
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E8F0EC] text-[11px] font-bold text-[#1B4332]">
                  {ownerName.slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden max-w-24 truncate sm:inline">{ownerName}</span>
                <ChevronDown size={13} className="text-[#6E6C65]" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-xl border border-[#E6E4DD] bg-white p-2 shadow-xl">
                  <div className="border-b border-[#E6E4DD] px-3 py-2">
                    <p className="truncate text-xs font-bold text-[#141413]">{ownerName}</p>
                    <p className="truncate text-[11px] text-[#6E6C65]">
                      {businessName} · <strong className="text-[#1B4332]">{userRole}</strong>
                    </p>
                  </div>
                  <div className="mt-1 space-y-0.5 text-xs">
                    <Link
                      href="/profile"
                      className="flex items-center gap-2 rounded-md px-3 py-2 text-[#3D3C38] hover:bg-[#FAF8F5] hover:text-[#141413]"
                    >
                      <UserCircle size={15} />
                      <span>User Profile &amp; Security</span>
                    </Link>
                    <Link
                      href="/workspaces"
                      className="flex items-center gap-2 rounded-md px-3 py-2 text-[#3D3C38] hover:bg-[#FAF8F5] hover:text-[#141413]"
                    >
                      <Building2 size={15} />
                      <span>Switch / Create Workspace</span>
                    </Link>
                    {canManageSettings && (
                      <Link
                        href="/settings"
                        className="flex items-center gap-2 rounded-md px-3 py-2 text-[#3D3C38] hover:bg-[#FAF8F5] hover:text-[#141413]"
                      >
                        <Settings size={15} />
                        <span>Workspace Settings</span>
                      </Link>
                    )}
                  </div>
                  {isAuthEnabled && (
                    <div className="mt-1 border-t border-[#E6E4DD] pt-1">
                      <form action={logoutAction}>
                        <button
                          type="submit"
                          className="flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold text-[#991B1B] hover:bg-[#FEE2E2]/50"
                        >
                          <LogOut size={15} />
                          <span>Sign out</span>
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Mobile Breadcrumb Bar */}
        <div className="no-print flex items-center gap-1 overflow-x-auto border-b border-[#E6E4DD] bg-white px-3 py-1.5 text-[11px] md:hidden">
          <Link href="/dashboard" className="shrink-0 font-medium text-[#6E6C65]">
            {businessName}
          </Link>
          {breadcrumbs.map((bc) => (
            <span key={bc.href} className="inline-flex shrink-0 items-center gap-1">
              <ChevronRight size={11} className="text-[#9E9B92]" />
              {bc.isLast ? (
                <span className="font-semibold text-[#141413]">{bc.label}</span>
              ) : (
                <Link href={bc.href} className="text-[#6E6C65]">
                  {bc.label}
                </Link>
              )}
            </span>
          ))}
        </div>

        <main className="mx-auto w-full max-w-7xl px-3 py-5 sm:px-6 sm:py-6">{children}</main>
      </div>

      <Suspense fallback={null}>
        <FloatingAiAssistant
          organizationId={activeOrganizationId}
          businessName={businessName}
          businessCategory={activeCategory}
          userRole={userRole}
          actorName={ownerName}
          language={language}
        />
      </Suspense>
    </div>
  );
}
