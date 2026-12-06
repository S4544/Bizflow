import { z } from "zod";
import {
  APPOINTMENT_STATUSES,
  ASSET_KINDS,
  ATTENDANCE_STATUSES,
  BUSINESS_CATEGORIES,
  COST_CATEGORIES,
  EVIDENCE_TYPES,
  LANGUAGES,
  LEAD_STAGES,
  MODULE_KEYS,
  PAYMENT_METHODS,
  PRIORITIES,
  PROJECT_BILLING_MODELS,
  PROJECT_STATUSES,
  STAFF_ROLES,
  TASK_STATUSES,
  TEMPLATE_IDS,
  WORK_MODES,
} from "@/domain/models/constants";
import { isValidPhone } from "@/domain/validations/phone";

/** Shared Zod schemas. Used by forms (client) AND server actions; the server always re-validates. */

const text = (max = 500) => z.string().trim().max(max);
const optionalText = (max = 500) => text(max).optional().default("");
const optionalId = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : undefined));
export const entityIdSchema = text(60).min(1, "validation.invalidId");
export const templateSelectionSchema = z.enum(TEMPLATE_IDS);

const strictBoolean = z.union([
  z.boolean(),
  z.enum(["true", "false", "1", "0", "on", "off"]).transform((v) => v === "true" || v === "1" || v === "on"),
]);

export const respondApprovalSchema = z.object({
  workOrderId: entityIdSchema,
  approved: strictBoolean,
  note: optionalText(300),
});

/** Accepts "YYYY-MM-DD" or "YYYY-MM-DDTHH:mm" and empty string. */
export const optionalDate = z
  .string()
  .trim()
  .optional()
  .transform((v, ctx) => {
    if (!v) return undefined;
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) {
      ctx.addIssue({ code: "custom", message: "validation.invalidDate" });
      return z.NEVER;
    }
    return d;
  });

/** Rupee amount typed by a user -> integer paise. Rejects negatives, NaN, >2 decimals. */
export const paiseFromRupees = (opts: { allowZero?: boolean } = {}) =>
  z
    .union([z.string(), z.number()])
    .transform((v, ctx) => {
      const s = String(v).trim().replace(/,/g, "");
      if (!/^\d+(\.\d{1,2})?$/.test(s)) {
        ctx.addIssue({ code: "custom", message: "validation.invalidAmount" });
        return z.NEVER;
      }
      const [w, f = ""] = s.split(".");
      const paise = Number(w) * 100 + Number(f.padEnd(2, "0"));
      if (paise > 100_000_000_00) {
        ctx.addIssue({ code: "custom", message: "validation.amountTooLarge" });
        return z.NEVER;
      }
      if (paise === 0 && !opts.allowZero) {
        ctx.addIssue({ code: "custom", message: "validation.amountPositive" });
        return z.NEVER;
      }
      return paise;
    });

export const customerSchema = z.object({
  fullName: text(120).min(2, "validation.nameRequired"),
  phone: text(30).refine(isValidPhone, "validation.phoneInvalid"),
  altPhone: optionalText(30),
  email: optionalText(200).refine((v) => v === "" || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v), "validation.emailInvalid"),
  address: optionalText(300),
  city: optionalText(80),
  state: optionalText(80),
  notes: optionalText(1000),
});
export type CustomerInput = z.input<typeof customerSchema>;

export const assetSchema = z.object({
  kind: z.enum(ASSET_KINDS),
  brand: optionalText(80),
  model: optionalText(80),
  serialNumber: optionalText(80),
  notes: optionalText(300),
});

export const workOrderSchema = z.object({
  template: z.enum(TEMPLATE_IDS),
  workMode: z.enum(WORK_MODES),
  customerId: text(60).min(1, "validation.customerRequired"),
  technicianId: optionalId,
  title: text(160).min(3, "validation.titleRequired"),
  reportedIssue: optionalText(2000),
  diagnosis: optionalText(2000),
  workPerformed: optionalText(2000),
  partsUsed: optionalText(1000),
  priority: z.enum(PRIORITIES).default("NORMAL"),
  agreedAmount: paiseFromRupees({ allowZero: true }).default(0),
  scheduledAt: optionalDate,
  expectedCompletionAt: optionalDate,
  siteAddress: optionalText(300),
  assetKind: z.enum(ASSET_KINDS).optional(),
  assetBrand: optionalText(80),
  assetModel: optionalText(80),
  assetSerial: optionalText(80),
  language: z.enum(LANGUAGES).default("en"),
  ticketNumber: z
    .string()
    .trim()
    .max(24)
    .optional()
    .transform((v) => (v ? v : undefined))
    .refine((v) => !v || /^[A-Z0-9-]+$/.test(v), "validation.ticketInvalid"), // normally auto-generated; explicit values must be unique
});
export type WorkOrderFormInput = z.input<typeof workOrderSchema>;

export const workOrderUpdateSchema = workOrderSchema
  .omit({ template: true, customerId: true, ticketNumber: true, assetKind: true, assetBrand: true, assetModel: true, assetSerial: true, siteAddress: true });

export const statusChangeSchema = z.object({
  status: text(60).min(1),
  note: optionalText(500),
});

export const noteSchema = z.object({ note: text(1000).min(1, "validation.noteRequired") });

export const paymentSchema = z.object({
  workOrderId: text(60).min(1),
  amount: paiseFromRupees(),
  method: z.enum(PAYMENT_METHODS),
  kind: z.enum(["PAYMENT", "REFUND"]).default("PAYMENT"),
  notes: optionalText(300),
  technicianId: optionalId,
  idempotencyKey: optionalId,
});

export const voidPaymentSchema = z.object({
  paymentId: text(60).min(1),
  reason: text(300).min(5, "validation.reasonRequired"),
});

export const costSchema = z.object({
  workOrderId: text(60).min(1),
  category: z.enum(COST_CATEGORIES),
  description: optionalText(200),
  amount: paiseFromRupees(),
  paidInCash: strictBoolean.default(false),
  technicianId: optionalId,
});

export const settlementSchema = z.object({
  technicianId: text(60).min(1),
  receivedById: text(60).min(1),
  amount: paiseFromRupees(),
  notes: optionalText(300),
});

export const evidenceMetaSchema = z.object({
  workOrderId: text(60).min(1),
  type: z.enum(EVIDENCE_TYPES),
  note: optionalText(500),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
});

export const staffSchema = z.object({
  name: text(100).min(2, "validation.nameRequired"),
  phone: optionalText(30),
  role: z.enum(STAFF_ROLES),
  joiningDate: optionalDate,
  active: strictBoolean.default(true),
});

export const settingsSchema = z.object({
  businessName: text(120).min(2, "validation.nameRequired"),
  ownerName: text(100).min(2, "validation.nameRequired"),
  phone: optionalText(30),
  email: optionalText(200).refine((v) => v === "" || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v), "validation.emailInvalid"),
  address: optionalText(300),
  city: optionalText(80),
  state: optionalText(80),
  logoUrl: optionalText(300),
  currency: z.enum(["INR"]).default("INR"),
  language: z.enum(LANGUAGES).default("en"),
  dateFormat: z.enum(["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"]).default("DD/MM/YYYY"),
  template: z.enum(TEMPLATE_IDS),
  defaultWorkflow: z.enum(TEMPLATE_IDS),
  ticketPrefix: text(8).regex(/^[A-Z0-9]{1,8}$/, "validation.prefixInvalid"),
});

export const resolveAlertSchema = z.object({
  alertId: text(60).min(1),
  note: text(500).min(3, "validation.noteRequired"),
});

export const intakeParseSchema = z.object({
  transcript: text(4000).min(5, "validation.transcriptRequired"),
  language: z.enum(LANGUAGES),
  customerId: optionalId,
  parserMode: z.enum(["AUTO", "GEMINI", "DEMO_RULES"]).optional().default("AUTO"),
});

export const intakeMultimodalParseSchema = z.object({
  transcript: optionalText(4000),
  language: z.enum(LANGUAGES).default("en"),
  customerId: optionalId,
  parserMode: z.enum(["AUTO", "GEMINI", "DEMO_RULES"]).optional().default("AUTO"),
});

export const intakeConfirmSchema = z.object({
  draftId: text(60).min(1),
  customerId: optionalId,
  newCustomerName: optionalText(120),
  newCustomerPhone: optionalText(30),
  title: text(160).min(3, "validation.titleRequired"),
  reportedIssue: optionalText(2000),
  workMode: z.enum(WORK_MODES),
  template: z.enum(TEMPLATE_IDS),
  priority: z.enum(PRIORITIES).default("NORMAL"),
  agreedAmount: paiseFromRupees({ allowZero: true }).default(0),
  scheduledAt: optionalDate,
  assetBrand: optionalText(80),
  assetModel: optionalText(80),
}).superRefine((val, ctx) => {
  if (!val.customerId && (!val.newCustomerName || !val.newCustomerPhone)) {
    ctx.addIssue({
      code: "custom",
      path: ["customerId"],
      message: "validation.customerRequired",
    });
  }
  if (!val.customerId && val.newCustomerPhone && !isValidPhone(val.newCustomerPhone)) {
    ctx.addIssue({
      code: "custom",
      path: ["newCustomerPhone"],
      message: "validation.phoneInvalid",
    });
  }
});

export const authLoginSchema = z.object({
  email: text(200).email("Please enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters.").max(128),
});

export const authRegisterSchema = z.object({
  fullName: text(100).min(2, "Full name is required (minimum 2 characters)."),
  email: text(200).email("Please enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128),
  preferredCategory: z.enum(BUSINESS_CATEGORIES).optional(),
});

export const contactInquirySchema = z.object({
  fullName: text(100).min(2, "Your full name is required (minimum 2 characters)."),
  businessName: optionalText(120),
  phone: optionalText(30).refine(
    (v) => !v || isValidPhone(v),
    "Please enter a valid 10-digit phone number (or leave blank).",
  ),
  email: text(200).email("Please enter a valid work email address."),
  category: text(120).min(2, "Please select an inquiry topic."),
  message: text(2000).min(10, "Please describe your inquiry (at least 10 characters)."),
});

export const authForgotPasswordSchema = z.object({
  email: text(200).email("Please enter a valid email address."),
});

export const authResetPasswordSchema = z.object({
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128),
});

export const organizationOnboardingSchema = z.object({
  businessName: text(120).min(2, "Business name is required (minimum 2 characters)."),
  ownerName: text(100).min(2, "Owner name is required (minimum 2 characters)."),
  phone: optionalText(30),
  city: optionalText(80),
  state: optionalText(80),
  address: optionalText(300),
  businessCategory: z.enum(BUSINESS_CATEGORIES).default("REPAIR"),
  businessSubtype: optionalText(120),
  branchName: optionalText(120),
  enabledModules: z.array(z.enum(MODULE_KEYS)).optional(),
  template: z.enum(TEMPLATE_IDS).default("REPAIR"),
  ticketPrefix: text(8)
    .toUpperCase()
    .regex(/^[A-Z0-9]{1,8}$/, "Prefix must be 1-8 uppercase letters or numbers.")
    .default("BF"),
});

export const branchSchema = z.object({
  code: text(16).toUpperCase().regex(/^[A-Z0-9_-]{2,16}$/, "Branch code must be 2-16 uppercase letters/numbers."),
  name: text(120).min(2, "Branch name is required."),
  phone: optionalText(30),
  address: optionalText(300),
  city: optionalText(80),
  state: optionalText(80),
  isMain: strictBoolean.default(false),
});

export const toggleModuleSchema = z.object({
  moduleKey: z.enum(MODULE_KEYS),
  enabled: strictBoolean,
});

export const switchBusinessCategorySchema = z.object({
  businessCategory: z.enum(BUSINESS_CATEGORIES),
  businessSubtype: optionalText(120),
});

// --- BUSINESS 1: REPAIR EXTENSIONS ---

export const sparePartSchema = z.object({
  sku: text(40).toUpperCase().min(2, "SKU is required."),
  name: text(140).min(2, "Part name is required."),
  compatibleModels: optionalText(240),
  costPrice: paiseFromRupees({ allowZero: true }).default(0),
  sellingPrice: paiseFromRupees({ allowZero: true }).default(0),
  stockQty: z.coerce.number().int().min(0).max(1_000_000).default(0),
  minStockQty: z.coerce.number().int().min(0).max(100_000).default(2),
});

export const consumeSparePartSchema = z.object({
  workOrderId: entityIdSchema,
  sparePartId: entityIdSchema,
  quantity: z.coerce.number().int().min(1).max(10_000).default(1),
});

export const repairDiagnosticSchema = z.object({
  workOrderId: entityIdSchema,
  technicianId: optionalId,
  findings: text(1000).min(3, "Diagnostic findings are required."),
  recommendedAction: optionalText(1000),
  estimatedParts: paiseFromRupees({ allowZero: true }).default(0),
  estimatedLabor: paiseFromRupees({ allowZero: true }).default(0),
  imei1: optionalText(40),
  serialNumber: optionalText(80),
  passcodeHint: optionalText(80),
  physicalCondition: optionalText(240),
});

// --- BUSINESS 2: HOME SERVICES EXTENSIONS ---

export const scheduledVisitCreateSchema = z.object({
  workOrderId: entityIdSchema,
  technicianId: optionalId,
  scheduledAt: z.string().trim().min(1, "Visit date/time is required.").transform((v, ctx) => {
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) {
      ctx.addIssue({ code: "custom", message: "Invalid visit date." });
      return z.NEVER;
    }
    return d;
  }),
  notes: optionalText(500),
});

export const serviceChecklistCreateSchema = z.object({
  workOrderId: entityIdSchema,
  templateType: z.enum(TEMPLATE_IDS).default("RO_SERVICE"),
  items: z.array(
    z.object({
      label: text(120).min(2),
      readingValue: optionalText(80),
      unit: optionalText(24),
      passed: strictBoolean.default(true),
    }),
  ).min(1, "At least one checklist item is required."),
});

export const amcContractCreateSchema = z.object({
  customerId: entityIdSchema,
  kind: z.enum(["AMC", "CMC", "WARRANTY_CARE"]).default("AMC"),
  startsAt: optionalDate,
  durationMonths: z.coerce.number().int().min(3).max(60).default(12),
  visitsCount: z.coerce.number().int().min(1).max(12).default(4),
  amount: paiseFromRupees({ allowZero: true }).default(0),
  notes: optionalText(500),
});

// --- BUSINESS 3: SALONS & BEAUTY STUDIOS ---

export const salonServiceSchema = z.object({
  categoryName: text(80).min(2).default("Hair & Styling"),
  code: text(30).toUpperCase().min(2, "Service code is required."),
  name: text(140).min(2, "Service name is required."),
  durationMins: z.coerce.number().int().min(5).max(600).default(30),
  price: paiseFromRupees(),
  taxRateBps: z.coerce.number().int().min(0).max(5000).default(1800),
  defaultCommissionBps: z.coerce.number().int().min(0).max(8000).default(1000),
});

export const stylistProfileSchema = z.object({
  staffId: entityIdSchema,
  chairLabel: optionalText(40),
  specialties: optionalText(200),
  commissionMode: z.enum(["PERCENTAGE", "FLAT"]).default("PERCENTAGE"),
  commissionRateBps: z.coerce.number().int().min(0).max(8000).default(1000),
  flatCommission: paiseFromRupees({ allowZero: true }).default(0),
});

export const appointmentCreateSchema = z.object({
  customerId: entityIdSchema,
  primaryStylistId: optionalId,
  scheduledStart: optionalDate,
  isWalkIn: strictBoolean.default(false),
  serviceIds: z.array(entityIdSchema).min(1, "Select at least one salon service."),
  discount: paiseFromRupees({ allowZero: true }).default(0),
  paymentMethod: z.enum(PAYMENT_METHODS).default("UPI"),
  markCompletedAndPaid: strictBoolean.default(false),
  notes: optionalText(400),
});

export const appointmentStatusSchema = z.object({
  appointmentId: entityIdSchema,
  status: z.enum(APPOINTMENT_STATUSES),
  paymentMethod: z.enum(PAYMENT_METHODS).optional().default("UPI"),
});

export const salonPackageCreateSchema = z.object({
  name: text(140).min(2, "Package name is required."),
  totalSessions: z.coerce.number().int().min(2).max(50).default(5),
  price: paiseFromRupees(),
  validityDays: z.coerce.number().int().min(7).max(730).default(180),
});

// --- BUSINESS 4: COACHING & TRAINING INSTITUTES ---

export const courseCreateSchema = z.object({
  code: text(30).toUpperCase().min(2, "Course code is required."),
  name: text(140).min(2, "Course name is required."),
  durationWeeks: z.coerce.number().int().min(1).max(200).default(12),
  defaultFee: paiseFromRupees({ allowZero: true }).default(0),
  description: optionalText(500),
});

export const batchCreateSchema = z.object({
  courseId: entityIdSchema,
  teacherId: optionalId,
  code: text(30).toUpperCase().min(2, "Batch code is required."),
  name: text(140).min(2, "Batch name is required."),
  scheduleSummary: text(120).default("Mon-Fri 09:00-10:30"),
  capacity: z.coerce.number().int().min(1).max(500).default(30),
});

export const studentAdmissionSchema = z.object({
  rollNumber: text(30).toUpperCase().min(2, "Roll number is required."),
  fullName: text(120).min(2, "Student name is required."),
  phone: text(30).refine(isValidPhone, "Valid 10-digit phone is required."),
  email: optionalText(200),
  guardianName: optionalText(120),
  guardianPhone: optionalText(30),
  batchId: entityIdSchema,
  totalFee: paiseFromRupees({ allowZero: true }).default(0),
  discount: paiseFromRupees({ allowZero: true }).default(0),
  installmentCount: z.coerce.number().int().min(1).max(12).default(3),
});

export const batchAttendanceSchema = z.object({
  batchId: entityIdSchema,
  topicCovered: optionalText(200),
  entries: z.array(
    z.object({
      studentId: entityIdSchema,
      status: z.enum(ATTENDANCE_STATUSES),
      remarks: optionalText(160),
    }),
  ).min(1, "At least one student attendance entry is required."),
});

export const feeInstallmentPaySchema = z.object({
  installmentId: entityIdSchema,
  amount: paiseFromRupees(),
  method: z.enum(PAYMENT_METHODS).default("UPI"),
  notes: optionalText(240),
});

export const examCreateWithResultsSchema = z.object({
  batchId: entityIdSchema,
  title: text(140).min(2, "Exam title is required."),
  maxMarks: z.coerce.number().int().min(10).max(1000).default(100),
  passMarks: z.coerce.number().int().min(1).max(1000).default(40),
  results: z.array(
    z.object({
      studentId: entityIdSchema,
      marksObtained: z.coerce.number().int().min(0).max(1000),
      isAbsent: strictBoolean.default(false),
    }),
  ).default([]),
});

// --- BUSINESS 5: RETAIL & WHOLESALE SHOPS ---

export const productCreateSchema = z.object({
  categoryName: optionalText(80),
  sku: text(40).toUpperCase().min(2, "SKU is required."),
  barcode: optionalText(60),
  name: text(160).min(2, "Product name is required."),
  brand: optionalText(80),
  unit: text(16).default("PCS"),
  hsnCode: optionalText(20),
  taxRateBps: z.coerce.number().int().min(0).max(5000).default(1800),
  costPrice: paiseFromRupees({ allowZero: true }).default(0),
  retailPrice: paiseFromRupees(),
  wholesalePrice: paiseFromRupees({ allowZero: true }).default(0),
  initialStockQty: z.coerce.number().int().min(0).max(1_000_000).default(0),
  reorderLevel: z.coerce.number().int().min(0).max(100_000).default(5),
  trackSerial: strictBoolean.default(false),
});

export const stockAdjustmentSchema = z.object({
  productId: entityIdSchema,
  qtyDelta: z.coerce.number().int().refine((n) => n !== 0, "Quantity delta cannot be zero."),
  notes: text(240).min(3, "Reason for stock adjustment is required."),
});

export const supplierCreateSchema = z.object({
  name: text(140).min(2, "Supplier name is required."),
  phone: optionalText(30),
  gstin: optionalText(30),
  address: optionalText(240),
});

export const purchaseOrderReceiveSchema = z.object({
  supplierId: entityIdSchema,
  productId: entityIdSchema,
  quantity: z.coerce.number().int().min(1).max(100_000),
  unitCost: paiseFromRupees(),
  notes: optionalText(240),
});

export const retailSaleCreateSchema = z.object({
  customerId: optionalId,
  saleType: z.enum(["RETAIL", "WHOLESALE"]).default("RETAIL"),
  paymentMethod: z.enum(PAYMENT_METHODS).default("CASH"),
  warrantyMonths: z.coerce.number().int().min(0).max(60).default(0),
  items: z.array(
    z.object({
      productId: entityIdSchema,
      quantity: z.coerce.number().int().min(1).max(10_000),
      discount: paiseFromRupees({ allowZero: true }).default(0),
      serialNumber: optionalText(80),
    }),
  ).min(1, "At least one sale item is required."),
});

export const saleReturnCreateSchema = z.object({
  saleId: entityIdSchema,
  productId: entityIdSchema,
  quantity: z.coerce.number().int().min(1).max(10_000),
  reason: text(240).min(3, "Return reason is required."),
});

// --- BUSINESS 6: AGENCIES & STUDIOS ---

export const leadCreateSchema = z.object({
  companyName: text(140).min(2, "Company name is required."),
  contactName: text(120).min(2, "Contact name is required."),
  phone: optionalText(30),
  email: optionalText(200),
  source: text(40).default("DIRECT"),
  estimatedValue: paiseFromRupees({ allowZero: true }).default(0),
  stage: z.enum(LEAD_STAGES).default("NEW"),
  notes: optionalText(500),
});

export const clientCreateSchema = z.object({
  companyName: text(140).min(2, "Client company name is required."),
  primaryContactName: text(120).min(2, "Primary contact name is required."),
  phone: optionalText(30),
  email: optionalText(200),
  gstin: optionalText(30),
  billingAddress: optionalText(300),
});

export const projectCreateSchema = z.object({
  clientId: entityIdSchema,
  code: text(30).toUpperCase().min(2, "Project code is required."),
  name: text(160).min(2, "Project name is required."),
  billingModel: z.enum(PROJECT_BILLING_MODELS).default("FIXED_PRICE"),
  status: z.enum(PROJECT_STATUSES).default("ACTIVE"),
  budget: paiseFromRupees({ allowZero: true }).default(0),
  dueDate: optionalDate,
  milestoneTitle: optionalText(140),
  milestoneAmount: paiseFromRupees({ allowZero: true }).default(0),
});

export const projectTaskCreateSchema = z.object({
  projectId: entityIdSchema,
  milestoneId: optionalId,
  assigneeId: optionalId,
  title: text(160).min(2, "Task title is required."),
  priority: z.enum(PRIORITIES).default("NORMAL"),
  status: z.enum(TASK_STATUSES).default("TODO"),
  estimatedMins: z.coerce.number().int().min(5).max(60_000).default(60),
});

export const timeEntryCreateSchema = z.object({
  projectId: entityIdSchema,
  taskId: optionalId,
  staffId: entityIdSchema,
  durationMins: z.coerce.number().int().min(5).max(1440),
  isBillable: strictBoolean.default(true),
  hourlyCost: paiseFromRupees({ allowZero: true }).default(0),
  hourlyBill: paiseFromRupees({ allowZero: true }).default(0),
  notes: optionalText(300),
});

export const deliverableCreateSchema = z.object({
  projectId: entityIdSchema,
  milestoneId: optionalId,
  title: text(160).min(2, "Deliverable title is required."),
  externalUrl: optionalText(300),
});

export const deliverableDecisionSchema = z.object({
  deliverableId: entityIdSchema,
  decision: z.enum(["APPROVED", "CHANGES_REQUESTED"]),
  feedback: optionalText(500),
});

export const clientInvoiceCreateSchema = z.object({
  clientId: entityIdSchema,
  projectId: optionalId,
  milestoneId: optionalId,
  subtotal: paiseFromRupees(),
  taxRateBps: z.coerce.number().int().min(0).max(5000).default(1800),
  markPaid: strictBoolean.default(false),
});

export const retainerCreateSchema = z.object({
  clientId: entityIdSchema,
  projectId: optionalId,
  monthlyFee: paiseFromRupees(),
  includedHours: z.coerce.number().int().min(0).max(1000).default(20),
});

export const projectExpenseCreateSchema = z.object({
  projectId: entityIdSchema,
  category: text(40).default("SOFTWARE"),
  description: text(200).min(2, "Expense description is required."),
  amount: paiseFromRupees(),
  isBillable: strictBoolean.default(false),
});
