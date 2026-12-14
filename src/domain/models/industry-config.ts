import {
  BUSINESS_CATEGORIES,
  BUSINESS_CATEGORY_LABELS,
  type BusinessCategory,
} from "./constants";

export type VerticalSlug =
  | "repair"
  | "home-services"
  | "salon"
  | "coaching"
  | "retail"
  | "agency";

export type SharedNavHref =
  | "/dashboard"
  | "/command-centre"
  | "/work-orders"
  | "/customers"
  | "/invoices"
  | "/money-guard"
  | "/inventory"
  | "/partners"
  | "/early-warnings"
  | "/voice-desk"
  | "/staff"
  | "/reports"
  | "/billing"
  | "/settings";

export type SearchTargetHref = "/work-orders" | "/customers" | "/invoices" | "/inventory";

export interface IndustryWorkspaceConfig {
  category: BusinessCategory;
  label: string;
  verticalSlug: VerticalSlug;
  verticalHref: `/verticals/${VerticalSlug}`;
  hubLabel: string;
  dashboardTitle: string;
  dashboardSubtitle: string;
  primaryAction: { label: string; href: string };
  visibleNavHrefs: readonly SharedNavHref[];
  navLabelOverrides: Partial<Record<SharedNavHref, string>>;
  searchTargets: readonly { value: SearchTargetHref; label: string }[];
  quickActions: readonly { label: string; href: string; primary?: boolean }[];
  inventoryAction?: { label: string; href: string };
}

export const INDUSTRY_CONFIG: Record<BusinessCategory, IndustryWorkspaceConfig> = {
  REPAIR: {
    category: "REPAIR",
    label: BUSINESS_CATEGORY_LABELS.REPAIR,
    verticalSlug: "repair",
    verticalHref: "/verticals/repair",
    hubLabel: "Repair · Bench & Parts",
    dashboardTitle: "Repair Operations Dashboard",
    dashboardSubtitle: "Track device tickets, diagnostics, spare parts, warranties, and technician cash custody.",
    primaryAction: { label: "+ New Repair Ticket", href: "/work-orders/new" },
    visibleNavHrefs: [
      "/dashboard",
      "/command-centre",
      "/work-orders",
      "/customers",
      "/invoices",
      "/money-guard",
      "/inventory",
      "/partners",
      "/early-warnings",
      "/voice-desk",
      "/staff",
      "/reports",
      "/billing",
      "/settings",
    ],
    navLabelOverrides: {
      "/work-orders": "Repair Tickets",
      "/inventory": "Spare Parts & Stock",
      "/voice-desk": "AI Intake & VoiceDesk",
    },
    searchTargets: [
      { value: "/work-orders", label: "Tickets" },
      { value: "/customers", label: "Customers" },
      { value: "/invoices", label: "Invoices" },
      { value: "/inventory", label: "Spare Parts" },
    ],
    quickActions: [
      { label: "+ New Repair Ticket", href: "/work-orders/new", primary: true },
      { label: "Bench Diagnostics & Parts", href: "/verticals/repair" },
      { label: "+ New Customer", href: "/customers/new" },
      { label: "Spare Parts & Stock", href: "/inventory" },
      { label: "Invoices & Receipts", href: "/invoices" },
      { label: "AI Intake Desk", href: "/voice-desk" },
      { label: "Cash Settlements", href: "/money-guard/settlements" },
    ],
    inventoryAction: { label: "Repair Parts Bench", href: "/verticals/repair" },
  },

  HOME_SERVICES: {
    category: "HOME_SERVICES",
    label: BUSINESS_CATEGORY_LABELS.HOME_SERVICES,
    verticalSlug: "home-services",
    verticalHref: "/verticals/home-services",
    hubLabel: "Field Visits & AMC",
    dashboardTitle: "Home Services & AMC Dashboard",
    dashboardSubtitle: "Manage RO/AC service visits, technician dispatch, AMC schedules, and field cash handovers.",
    primaryAction: { label: "+ New Service Job", href: "/work-orders/new" },
    visibleNavHrefs: [
      "/dashboard",
      "/command-centre",
      "/work-orders",
      "/customers",
      "/invoices",
      "/money-guard",
      "/inventory",
      "/partners",
      "/early-warnings",
      "/voice-desk",
      "/staff",
      "/reports",
      "/billing",
      "/settings",
    ],
    navLabelOverrides: {
      "/work-orders": "Service Jobs",
      "/inventory": "Parts & Filters",
      "/voice-desk": "AI Call & Intake",
    },
    searchTargets: [
      { value: "/work-orders", label: "Service Jobs" },
      { value: "/customers", label: "Customers" },
      { value: "/invoices", label: "Invoices" },
      { value: "/inventory", label: "Parts & Filters" },
    ],
    quickActions: [
      { label: "+ New Service Job", href: "/work-orders/new", primary: true },
      { label: "Field Dispatch & AMC", href: "/verticals/home-services" },
      { label: "+ New Customer", href: "/customers/new" },
      { label: "Invoices & Receipts", href: "/invoices" },
      { label: "Parts & Filters", href: "/inventory" },
      { label: "Tech Cash Handover", href: "/money-guard/settlements" },
    ],
    inventoryAction: { label: "Field Dispatch & AMC", href: "/verticals/home-services" },
  },

  SALON: {
    category: "SALON",
    label: BUSINESS_CATEGORY_LABELS.SALON,
    verticalSlug: "salon",
    verticalHref: "/verticals/salon",
    hubLabel: "Appointments & Salon POS",
    dashboardTitle: "Salon & Beauty Studio Dashboard",
    dashboardSubtitle: "Manage client appointments, walk-in billing, memberships, stylist commissions, and retail products.",
    primaryAction: { label: "+ Book Appointment", href: "/verticals/salon" },
    visibleNavHrefs: [
      "/dashboard",
      "/command-centre",
      "/customers",
      "/invoices",
      "/money-guard",
      "/inventory",
      "/early-warnings",
      "/voice-desk",
      "/staff",
      "/reports",
      "/billing",
      "/settings",
    ],
    navLabelOverrides: {
      "/customers": "Clients",
      "/invoices": "Salon Bills & Invoices",
      "/inventory": "Retail Products",
      "/staff": "Stylists & Team",
    },
    searchTargets: [
      { value: "/customers", label: "Clients" },
      { value: "/invoices", label: "Bills" },
      { value: "/inventory", label: "Products" },
    ],
    quickActions: [
      { label: "+ Book Appointment / POS", href: "/verticals/salon", primary: true },
      { label: "+ New Client Profile", href: "/customers/new" },
      { label: "Salon Bills & Invoices", href: "/invoices" },
      { label: "Retail Products", href: "/inventory" },
      { label: "Stylists & Team", href: "/staff" },
      { label: "MoneyGuard Ledger", href: "/money-guard/ledger" },
    ],
    inventoryAction: { label: "Salon Appointments & POS", href: "/verticals/salon" },
  },

  COACHING: {
    category: "COACHING",
    label: BUSINESS_CATEGORY_LABELS.COACHING,
    verticalSlug: "coaching",
    verticalHref: "/verticals/coaching",
    hubLabel: "Students, Batches & Fees",
    dashboardTitle: "Coaching & Training Dashboard",
    dashboardSubtitle: "Track student admissions, batches, attendance, fee installments, exams, and certificates.",
    primaryAction: { label: "+ Admit Student / Batch", href: "/verticals/coaching" },
    visibleNavHrefs: [
      "/dashboard",
      "/command-centre",
      "/customers",
      "/invoices",
      "/money-guard",
      "/early-warnings",
      "/voice-desk",
      "/staff",
      "/reports",
      "/billing",
      "/settings",
    ],
    navLabelOverrides: {
      "/customers": "Enquiries & Contacts",
      "/invoices": "Fee Receipts & Invoices",
      "/money-guard": "Fee Ledger",
      "/staff": "Faculty & Staff",
      "/voice-desk": "AI Enquiry Desk",
    },
    searchTargets: [
      { value: "/customers", label: "Contacts" },
      { value: "/invoices", label: "Fee Receipts" },
    ],
    quickActions: [
      { label: "+ Admit Student / Batch", href: "/verticals/coaching", primary: true },
      { label: "Fee Receipts & Invoices", href: "/invoices" },
      { label: "Fee Ledger", href: "/money-guard/ledger" },
      { label: "Faculty & Staff", href: "/staff" },
      { label: "AI Enquiry Desk", href: "/voice-desk" },
      { label: "Financial Reports", href: "/reports" },
    ],
  },

  RETAIL: {
    category: "RETAIL",
    label: BUSINESS_CATEGORY_LABELS.RETAIL,
    verticalSlug: "retail",
    verticalHref: "/verticals/retail",
    hubLabel: "POS, Billing & Purchasing",
    dashboardTitle: "Retail & Wholesale Dashboard",
    dashboardSubtitle: "Run GST POS billing, SKU stock control, supplier purchase orders, returns, and sales analytics.",
    primaryAction: { label: "+ New GST POS Sale", href: "/verticals/retail" },
    visibleNavHrefs: [
      "/dashboard",
      "/command-centre",
      "/customers",
      "/invoices",
      "/money-guard",
      "/inventory",
      "/partners",
      "/early-warnings",
      "/staff",
      "/reports",
      "/billing",
      "/settings",
    ],
    navLabelOverrides: {
      "/invoices": "POS Tax Invoices",
      "/inventory": "SKU Inventory & Stock",
      "/partners": "Suppliers & Payables",
    },
    searchTargets: [
      { value: "/inventory", label: "SKU Stock" },
      { value: "/invoices", label: "Tax Invoices" },
      { value: "/customers", label: "Customers" },
    ],
    quickActions: [
      { label: "+ New GST POS Sale", href: "/verticals/retail", primary: true },
      { label: "SKU Inventory & Stock", href: "/inventory" },
      { label: "POS Tax Invoices", href: "/invoices" },
      { label: "+ New Customer", href: "/customers/new" },
      { label: "Suppliers & Payables", href: "/partners" },
      { label: "Sales & Profit Reports", href: "/reports" },
    ],
    inventoryAction: { label: "Retail POS & Purchasing", href: "/verticals/retail" },
  },

  AGENCY: {
    category: "AGENCY",
    label: BUSINESS_CATEGORY_LABELS.AGENCY,
    verticalSlug: "agency",
    verticalHref: "/verticals/agency",
    hubLabel: "Clients, Projects & Time",
    dashboardTitle: "Agency & Studio Dashboard",
    dashboardSubtitle: "Manage leads, client projects, billable time logs, deliverables, retainers, and milestone invoices.",
    primaryAction: { label: "+ New Project / Time Log", href: "/verticals/agency" },
    visibleNavHrefs: [
      "/dashboard",
      "/command-centre",
      "/work-orders",
      "/customers",
      "/invoices",
      "/money-guard",
      "/partners",
      "/early-warnings",
      "/staff",
      "/reports",
      "/billing",
      "/settings",
    ],
    navLabelOverrides: {
      "/work-orders": "Deliverables & Tasks",
      "/customers": "Clients",
      "/invoices": "Client GST Invoices",
      "/partners": "Contractors & Payables",
      "/staff": "Team & Consultants",
    },
    searchTargets: [
      { value: "/customers", label: "Clients" },
      { value: "/invoices", label: "Invoices" },
      { value: "/work-orders", label: "Tasks" },
    ],
    quickActions: [
      { label: "+ New Project / Time Log", href: "/verticals/agency", primary: true },
      { label: "Client GST Invoices", href: "/invoices" },
      { label: "+ New Client", href: "/customers/new" },
      { label: "Deliverables & Tasks", href: "/work-orders" },
      { label: "Team & Consultants", href: "/staff" },
      { label: "Profitability Reports", href: "/reports" },
    ],
  },
};

export function resolveBusinessCategory(raw: string | null | undefined): BusinessCategory {
  if (raw && (BUSINESS_CATEGORIES as readonly string[]).includes(raw)) {
    return raw as BusinessCategory;
  }
  return "REPAIR";
}

export function getIndustryConfig(raw: string | null | undefined): IndustryWorkspaceConfig {
  return INDUSTRY_CONFIG[resolveBusinessCategory(raw)];
}

export function categoryForVerticalSlug(slug: string): BusinessCategory | null {
  for (const cfg of Object.values(INDUSTRY_CONFIG)) {
    if (cfg.verticalSlug === slug) return cfg.category;
  }
  return null;
}
