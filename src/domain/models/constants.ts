/** Shared domain constants. Values are stored as strings in the database. */

export const TEMPLATE_IDS = ["REPAIR", "RO_SERVICE", "AC_SERVICE", "INSTALLATION"] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];

export const BUSINESS_CATEGORIES = [
  "REPAIR",
  "HOME_SERVICES",
  "SALON",
  "COACHING",
  "RETAIL",
  "AGENCY",
] as const;
export type BusinessCategory = (typeof BUSINESS_CATEGORIES)[number];

export const BUSINESS_CATEGORY_LABELS: Record<BusinessCategory, string> = {
  REPAIR: "Mobile, Laptop & Electronics Repair",
  HOME_SERVICES: "RO, AC & Home Services",
  SALON: "Salons, Spas & Beauty Studios",
  COACHING: "Coaching & Training Institutes",
  RETAIL: "Retail & Wholesale Shops",
  AGENCY: "Agencies, Studios & Consulting",
};

export const BUSINESS_SUBTYPES: Record<BusinessCategory, readonly string[]> = {
  REPAIR: ["Mobile & Smartphone Repair", "Laptop & Computer Service", "Multi-Brand Electronics Repair"],
  HOME_SERVICES: ["RO & Water Purifier Service", "AC & HVAC Installation/Repair", "CCTV, Solar & Electrical Service"],
  SALON: ["Hair & Unisex Salon", "Beauty Parlour & Bridal Studio", "Spa, Wellness & Grooming Studio"],
  COACHING: ["Academic & Tuition Classes", "Competitive Exam Coaching", "Computer, IT & Skill Training Institute"],
  RETAIL: ["Mobile, Computer & Electronics Shop", "General Retail & Supermarket", "Wholesale & Distribution Hub"],
  AGENCY: ["Digital Marketing & Creative Agency", "Software & IT Consulting Studio", "Photography & Design Studio"],
};

export const MODULE_KEYS = [
  "repair_diagnostics",
  "spare_parts",
  "warranties",
  "home_checklists",
  "amc_contracts",
  "salon_appointments",
  "salon_memberships",
  "salon_commissions",
  "coaching_batches",
  "coaching_attendance",
  "coaching_fees",
  "coaching_exams",
  "retail_pos",
  "retail_inventory",
  "retail_purchasing",
  "agency_leads",
  "agency_projects",
  "agency_timesheets",
  "agency_retainers",
] as const;
export type ModuleKey = (typeof MODULE_KEYS)[number];

export const DEFAULT_CATEGORY_MODULES: Record<BusinessCategory, readonly ModuleKey[]> = {
  REPAIR: ["repair_diagnostics", "spare_parts", "warranties"],
  HOME_SERVICES: ["home_checklists", "amc_contracts", "warranties"],
  SALON: ["salon_appointments", "salon_memberships", "salon_commissions", "retail_inventory"],
  COACHING: ["coaching_batches", "coaching_attendance", "coaching_fees", "coaching_exams"],
  RETAIL: ["retail_pos", "retail_inventory", "retail_purchasing", "warranties"],
  AGENCY: ["agency_leads", "agency_projects", "agency_timesheets", "agency_retainers"],
};

export function defaultTemplateForCategory(category: BusinessCategory): TemplateId {
  switch (category) {
    case "REPAIR":
      return "REPAIR";
    case "HOME_SERVICES":
      return "RO_SERVICE";
    case "SALON":
      return "REPAIR";
    case "COACHING":
      return "INSTALLATION";
    case "RETAIL":
      return "INSTALLATION";
    case "AGENCY":
      return "INSTALLATION";
  }
}

export const WORK_MODES = ["IN_SHOP", "ON_SITE", "INSTALLATION"] as const;
export type WorkMode = (typeof WORK_MODES)[number];

export const PRIORITIES = ["LOW", "NORMAL", "HIGH", "URGENT"] as const;
export type Priority = (typeof PRIORITIES)[number];

export const PAYMENT_METHODS = ["CASH", "UPI", "CARD", "BANK_TRANSFER", "OTHER"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_KINDS = ["PAYMENT", "REFUND"] as const;
export type PaymentKind = (typeof PAYMENT_KINDS)[number];

export const PAYMENT_STATUSES = ["RECORDED", "VOIDED"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const COST_CATEGORIES = ["PARTS", "LABOUR", "TRAVEL", "OTHER"] as const;
export type CostCategory = (typeof COST_CATEGORIES)[number];

export const STAFF_ROLES = ["OWNER", "MANAGER", "STAFF", "RECEPTIONIST", "TECHNICIAN"] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

export const EVIDENCE_TYPES = [
  "BEFORE_PHOTO",
  "AFTER_PHOTO",
  "WORK_NOTE",
  "SERVICE_DOCUMENT",
  "CUSTOMER_ACK",
  "LOCATION",
] as const;
export type EvidenceType = (typeof EVIDENCE_TYPES)[number];

export const EVENT_TYPES = [
  "JOB_CREATED",
  "COMPLAINT_RECORDED",
  "TECHNICIAN_ASSIGNED",
  "QUOTATION",
  "CUSTOMER_APPROVAL",
  "WORK_STARTED",
  "STATUS_CHANGED",
  "NOTE",
  "EVIDENCE_ADDED",
  "PARTS_RECORDED",
  "COST_ADDED",
  "PAYMENT_RECEIVED",
  "PAYMENT_VOIDED",
  "JOB_COMPLETED",
  "CUSTOMER_ACKNOWLEDGED",
  "WARRANTY_CREATED",
  "FOLLOW_UP_SCHEDULED",
  "JOB_UPDATED",
  "CORRECTION",
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const ALERT_TYPES = [
  "OVERDUE_JOB",
  "PENDING_APPROVAL",
  "OUTSTANDING_PAYMENT",
  "CASH_NOT_RECONCILED",
  "MISSING_EVIDENCE",
  "LOW_MARGIN",
  "REPEAT_COMPLAINT",
  "WARRANTY_EXPIRING",
  "AMC_DUE",
  "LOW_STOCK",
  "OUT_OF_STOCK",
  "INSTALLMENT_OVERDUE",
  "PROJECT_OVER_BUDGET",
] as const;
export type AlertType = (typeof ALERT_TYPES)[number];

export const SEVERITIES = ["LOW", "MEDIUM", "HIGH"] as const;
export type Severity = (typeof SEVERITIES)[number];

export const LANGUAGES = ["en", "hi", "mr"] as const;
export type Language = (typeof LANGUAGES)[number];

export const ASSET_KINDS = ["PHONE", "LAPTOP", "RO_PURIFIER", "AC", "CCTV", "SOLAR", "OTHER"] as const;
export type AssetKind = (typeof ASSET_KINDS)[number];

export const INVENTORY_MOVEMENT_TYPES = [
  "PURCHASE_RECEIPT",
  "SALE",
  "SALE_RETURN",
  "ADJUSTMENT",
  "TRANSFER_OUT",
  "TRANSFER_IN",
  "REPAIR_CONSUMPTION",
] as const;
export type InventoryMovementType = (typeof INVENTORY_MOVEMENT_TYPES)[number];

export const APPOINTMENT_STATUSES = [
  "BOOKED",
  "CONFIRMED",
  "IN_SERVICE",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const ATTENDANCE_STATUSES = ["PRESENT", "ABSENT", "LATE", "EXCUSED"] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export const LEAD_STAGES = ["NEW", "QUALIFIED", "PROPOSAL_SENT", "WON", "LOST"] as const;
export type LeadStage = (typeof LEAD_STAGES)[number];

export const PROJECT_BILLING_MODELS = [
  "FIXED_PRICE",
  "MILESTONE",
  "TIME_AND_MATERIALS",
  "RETAINER",
] as const;
export type ProjectBillingModel = (typeof PROJECT_BILLING_MODELS)[number];

export const PROJECT_STATUSES = [
  "PLANNING",
  "ACTIVE",
  "ON_HOLD",
  "COMPLETED",
  "CANCELLED",
] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const TASK_STATUSES = ["TODO", "IN_PROGRESS", "REVIEW", "DONE"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];
