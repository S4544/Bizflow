import fs from "node:fs";
import path from "node:path";

const DOMAIN_MODELS_PRISMA = `
// ============================================================================
// MULTI-BUSINESS SAAS PLATFORM EXTENSIONS (SHARED + 6 BUSINESS DOMAINS)
// ============================================================================

model Branch {
  id             String   @id @default(cuid())
  organizationId String
  code           String
  name           String
  phone          String   @default("")
  address        String   @default("")
  city           String   @default("")
  state          String   @default("")
  isMain         Boolean  @default(false)
  active         Boolean  @default(true)
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  organization Organization   @relation(fields: [organizationId], references: [id])
  accessGrants BranchAccess[]

  @@unique([organizationId, code])
  @@index([organizationId, active])
}

model BranchAccess {
  id             String   @id @default(cuid())
  organizationId String
  memberId       String
  branchId       String
  createdAt      DateTime @default(now())

  organization Organization       @relation(fields: [organizationId], references: [id])
  member       OrganizationMember @relation(fields: [memberId], references: [id])
  branch       Branch             @relation(fields: [branchId], references: [id])

  @@unique([memberId, branchId])
  @@index([organizationId, branchId])
  @@index([memberId])
  @@index([branchId])
}

model OrganizationModule {
  id             String   @id @default(cuid())
  organizationId String
  moduleKey      String
  enabled        Boolean  @default(true)
  configJson     String   @default("{}")
  updatedAt      DateTime @updatedAt

  organization Organization @relation(fields: [organizationId], references: [id])

  @@unique([organizationId, moduleKey])
  @@index([organizationId, enabled])
}

model PaymentAllocation {
  id             String   @id @default(cuid())
  organizationId String
  paymentId      String?
  targetType     String
  targetId       String
  amountPaise    Int
  method         String   @default("CASH")
  notes          String   @default("")
  createdAt      DateTime @default(now())

  organization Organization @relation(fields: [organizationId], references: [id])

  @@index([organizationId, targetType, targetId])
}

// --- BUSINESS 1: MOBILE & LAPTOP REPAIR EXTENSIONS ---

model DeviceIdentifier {
  id                  String   @id @default(cuid())
  organizationId      String
  assetId             String
  imei1               String   @default("")
  imei2               String   @default("")
  serialNumber        String   @default("")
  passcodeHint        String   @default("")
  physicalCondition   String   @default("")
  accessoriesReceived String   @default("")
  createdAt           DateTime @default(now())

  organization Organization @relation(fields: [organizationId], references: [id])
  asset        Asset        @relation(fields: [assetId], references: [id])

  @@index([organizationId, imei1])
  @@index([organizationId, serialNumber])
  @@index([assetId])
}

model RepairDiagnostic {
  id                  String   @id @default(cuid())
  organizationId      String
  workOrderId         String
  technicianId        String?
  checklistJson       String   @default("{}")
  findings            String   @default("")
  recommendedAction   String   @default("")
  estimatedPartsPaise Int      @default(0)
  estimatedLaborPaise Int      @default(0)
  createdAt           DateTime @default(now())

  organization Organization @relation(fields: [organizationId], references: [id])
  workOrder    WorkOrder    @relation(fields: [workOrderId], references: [id])
  technician   StaffMember? @relation(fields: [technicianId], references: [id])

  @@index([organizationId, workOrderId])
  @@index([workOrderId])
  @@index([technicianId])
}

model SparePart {
  id               String   @id @default(cuid())
  organizationId   String
  sku              String
  name             String
  compatibleModels String   @default("")
  costPaise        Int      @default(0)
  sellingPaise     Int      @default(0)
  stockQty         Int      @default(0)
  minStockQty      Int      @default(2)
  active           Boolean  @default(true)
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt

  organization Organization @relation(fields: [organizationId], references: [id])
  usages       RepairPart[]

  @@unique([organizationId, sku])
  @@index([organizationId, active])
}

model RepairPart {
  id              String   @id @default(cuid())
  organizationId  String
  workOrderId     String
  sparePartId     String
  quantity        Int      @default(1)
  unitCostPaise   Int      @default(0)
  unitPricePaise  Int      @default(0)
  totalPricePaise Int      @default(0)
  createdAt       DateTime @default(now())

  organization Organization @relation(fields: [organizationId], references: [id])
  workOrder    WorkOrder    @relation(fields: [workOrderId], references: [id])
  sparePart    SparePart    @relation(fields: [sparePartId], references: [id])

  @@index([organizationId, workOrderId])
  @@index([workOrderId])
  @@index([sparePartId])
}

model Warranty {
  id             String   @id @default(cuid())
  organizationId String
  workOrderId    String   @unique
  customerId     String
  assetId        String?
  startsAt       DateTime @default(now())
  endsAt         DateTime
  terms          String   @default("30-day repair service warranty on replaced parts and labor.")
  status         String   @default("ACTIVE")
  createdAt      DateTime @default(now())

  organization Organization    @relation(fields: [organizationId], references: [id])
  workOrder    WorkOrder       @relation(fields: [workOrderId], references: [id])
  customer     Customer        @relation(fields: [customerId], references: [id])
  claims       WarrantyClaim[]

  @@index([organizationId, endsAt])
  @@index([customerId])
}

model WarrantyClaim {
  id               String   @id @default(cuid())
  organizationId   String
  warrantyId       String
  claimWorkOrderId String?
  issueReported    String
  resolution       String   @default("")
  status           String   @default("OPEN")
  createdAt        DateTime @default(now())

  organization Organization @relation(fields: [organizationId], references: [id])
  warranty     Warranty     @relation(fields: [warrantyId], references: [id])

  @@index([organizationId, warrantyId])
  @@index([warrantyId])
}

// --- BUSINESS 2: RO, AC & HOME SERVICES EXTENSIONS ---

model ServiceChecklist {
  id             String    @id @default(cuid())
  organizationId String
  workOrderId    String
  visitId        String?
  templateType   String    @default("RO_SERVICE")
  completedById  String?
  completedAt    DateTime?
  createdAt      DateTime  @default(now())

  organization Organization    @relation(fields: [organizationId], references: [id])
  workOrder    WorkOrder       @relation(fields: [workOrderId], references: [id])
  items        ChecklistItem[]

  @@index([organizationId, workOrderId])
  @@index([workOrderId])
}

model ChecklistItem {
  id             String   @id @default(cuid())
  organizationId String
  checklistId    String
  label          String
  readingValue   String   @default("")
  unit           String   @default("")
  passed         Boolean  @default(true)
  createdAt      DateTime @default(now())

  organization Organization     @relation(fields: [organizationId], references: [id])
  checklist    ServiceChecklist @relation(fields: [checklistId], references: [id])

  @@index([organizationId, checklistId])
  @@index([checklistId])
}

model MaintenanceSchedule {
  id                   String   @id @default(cuid())
  organizationId       String
  contractId           String
  customerId           String
  visitNumber          Int      @default(1)
  dueDate              DateTime
  generatedWorkOrderId String?
  status               String   @default("PENDING")
  notes                String   @default("")
  createdAt            DateTime @default(now())

  organization Organization    @relation(fields: [organizationId], references: [id])
  contract     ServiceContract @relation(fields: [contractId], references: [id])
  customer     Customer        @relation(fields: [customerId], references: [id])

  @@index([organizationId, dueDate, status])
  @@index([contractId])
  @@index([customerId])
}

model ServiceMaterial {
  id              String   @id @default(cuid())
  organizationId  String
  workOrderId     String
  itemName        String
  quantity        Int      @default(1)
  unit            String   @default("pcs")
  unitCostPaise   Int      @default(0)
  unitPricePaise  Int      @default(0)
  totalPricePaise Int      @default(0)
  createdAt       DateTime @default(now())

  organization Organization @relation(fields: [organizationId], references: [id])
  workOrder    WorkOrder    @relation(fields: [workOrderId], references: [id])

  @@index([organizationId, workOrderId])
  @@index([workOrderId])
}

// --- BUSINESS 3: SALONS & BEAUTY STUDIOS ---

model SalonService {
  id                   String   @id @default(cuid())
  organizationId       String
  categoryName         String   @default("General")
  code                 String
  name                 String
  durationMins         Int      @default(30)
  pricePaise           Int
  taxRateBps           Int      @default(1800)
  defaultCommissionBps Int      @default(1000)
  active               Boolean  @default(true)
  createdAt            DateTime @default(now())

  organization        Organization         @relation(fields: [organizationId], references: [id])
  appointmentServices AppointmentService[]

  @@unique([organizationId, code])
  @@index([organizationId, categoryName, active])
}

model StylistProfile {
  id                  String   @id @default(cuid())
  organizationId      String
  staffId             String   @unique
  chairLabel          String   @default("")
  specialties         String   @default("")
  commissionMode      String   @default("PERCENTAGE")
  commissionRateBps   Int      @default(1000)
  flatCommissionPaise Int      @default(0)
  createdAt           DateTime @default(now())

  organization Organization @relation(fields: [organizationId], references: [id])
  staff        StaffMember  @relation(fields: [staffId], references: [id])

  @@index([organizationId, staffId])
}

model Appointment {
  id               String   @id @default(cuid())
  organizationId   String
  bookingNumber    String
  customerId       String
  primaryStylistId String?
  scheduledStart   DateTime
  scheduledEnd     DateTime
  isWalkIn         Boolean  @default(false)
  status           String   @default("BOOKED")
  subtotalPaise    Int      @default(0)
  discountPaise    Int      @default(0)
  taxPaise         Int      @default(0)
  totalPaise       Int      @default(0)
  paidPaise        Int      @default(0)
  paymentMethod    String   @default("CASH")
  notes            String   @default("")
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt

  organization   Organization         @relation(fields: [organizationId], references: [id])
  customer       Customer             @relation(fields: [customerId], references: [id])
  primaryStylist StaffMember?         @relation(fields: [primaryStylistId], references: [id])
  services       AppointmentService[]
  commissions    Commission[]

  @@unique([organizationId, bookingNumber])
  @@index([organizationId, scheduledStart, status])
  @@index([customerId])
  @@index([primaryStylistId])
}

model AppointmentService {
  id             String   @id @default(cuid())
  organizationId String
  appointmentId  String
  salonServiceId String
  stylistId      String?
  pricePaise     Int
  discountPaise  Int      @default(0)
  durationMins   Int      @default(30)
  createdAt      DateTime @default(now())

  organization Organization @relation(fields: [organizationId], references: [id])
  appointment  Appointment  @relation(fields: [appointmentId], references: [id])
  salonService SalonService @relation(fields: [salonServiceId], references: [id])
  stylist      StaffMember? @relation(fields: [stylistId], references: [id])

  @@index([organizationId, appointmentId])
  @@index([appointmentId])
  @@index([salonServiceId])
  @@index([stylistId])
}

model ServicePackage {
  id             String   @id @default(cuid())
  organizationId String
  name           String
  totalSessions  Int      @default(5)
  pricePaise     Int
  validityDays   Int      @default(180)
  active         Boolean  @default(true)
  createdAt      DateTime @default(now())

  organization Organization        @relation(fields: [organizationId], references: [id])
  redemptions  PackageRedemption[]

  @@index([organizationId, active])
}

model PackageRedemption {
  id             String   @id @default(cuid())
  organizationId String
  packageId      String
  customerId     String
  sessionsTotal  Int
  sessionsUsed   Int      @default(0)
  paidPaise      Int      @default(0)
  startsAt       DateTime @default(now())
  endsAt         DateTime
  status         String   @default("ACTIVE")
  createdAt      DateTime @default(now())

  organization Organization   @relation(fields: [organizationId], references: [id])
  package      ServicePackage @relation(fields: [packageId], references: [id])
  customer     Customer       @relation(fields: [customerId], references: [id])

  @@index([organizationId, customerId])
  @@index([packageId])
  @@index([customerId])
}

model Commission {
  id                 String   @id @default(cuid())
  organizationId     String
  stylistId          String
  appointmentId      String
  serviceAmountPaise Int
  commissionPaise    Int
  status             String   @default("EARNED")
  earnedAt           DateTime @default(now())
  createdAt          DateTime @default(now())

  organization Organization @relation(fields: [organizationId], references: [id])
  stylist      StaffMember  @relation(fields: [stylistId], references: [id])
  appointment  Appointment  @relation(fields: [appointmentId], references: [id])

  @@index([organizationId, stylistId, earnedAt])
  @@index([stylistId])
  @@index([appointmentId])
}

// --- BUSINESS 4: COACHING & TRAINING INSTITUTES ---

model Student {
  id               String   @id @default(cuid())
  organizationId   String
  rollNumber       String
  fullName         String
  phone            String
  email            String   @default("")
  guardianName     String   @default("")
  guardianPhone    String   @default("")
  guardianRelation String   @default("PARENT")
  address          String   @default("")
  joinedAt         DateTime @default(now())
  status           String   @default("ACTIVE")
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt

  organization Organization        @relation(fields: [organizationId], references: [id])
  enrollments  BatchEnrollment[]
  attendance   Attendance[]
  feeAccounts  StudentFeeAccount[]
  examResults  ExaminationResult[]
  certificates Certificate[]

  @@unique([organizationId, rollNumber])
  @@index([organizationId, status])
}

model Course {
  id              String   @id @default(cuid())
  organizationId  String
  code            String
  name            String
  durationWeeks   Int      @default(12)
  defaultFeePaise Int      @default(0)
  description     String   @default("")
  active          Boolean  @default(true)
  createdAt       DateTime @default(now())

  organization Organization @relation(fields: [organizationId], references: [id])
  batches      Batch[]

  @@unique([organizationId, code])
  @@index([organizationId, active])
}

model Batch {
  id              String    @id @default(cuid())
  organizationId  String
  courseId        String
  teacherId       String?
  code            String
  name            String
  scheduleSummary String    @default("Mon-Fri 09:00-10:30")
  capacity        Int       @default(30)
  startsAt        DateTime  @default(now())
  endsAt          DateTime?
  status          String    @default("ACTIVE")
  createdAt       DateTime  @default(now())

  organization Organization        @relation(fields: [organizationId], references: [id])
  course       Course              @relation(fields: [courseId], references: [id])
  teacher      StaffMember?        @relation(fields: [teacherId], references: [id])
  enrollments  BatchEnrollment[]
  sessions     ClassSession[]
  feeAccounts  StudentFeeAccount[]
  exams        Examination[]
  certificates Certificate[]

  @@unique([organizationId, code])
  @@index([organizationId, status])
  @@index([courseId])
  @@index([teacherId])
}

model BatchEnrollment {
  id             String   @id @default(cuid())
  organizationId String
  batchId        String
  studentId      String
  enrolledAt     DateTime @default(now())
  status         String   @default("ACTIVE")

  organization Organization @relation(fields: [organizationId], references: [id])
  batch        Batch        @relation(fields: [batchId], references: [id])
  student      Student      @relation(fields: [studentId], references: [id])

  @@unique([batchId, studentId])
  @@index([organizationId, batchId])
  @@index([batchId])
  @@index([studentId])
}

model ClassSession {
  id             String   @id @default(cuid())
  organizationId String
  batchId        String
  teacherId      String?
  sessionDate    DateTime @default(now())
  startTime      String   @default("09:00")
  endTime        String   @default("10:30")
  topicCovered   String   @default("")
  status         String   @default("CONDUCTED")
  createdAt      DateTime @default(now())

  organization Organization @relation(fields: [organizationId], references: [id])
  batch        Batch        @relation(fields: [batchId], references: [id])
  teacher      StaffMember? @relation(fields: [teacherId], references: [id])
  attendance   Attendance[]

  @@index([organizationId, batchId, sessionDate])
  @@index([batchId])
  @@index([teacherId])
}

model Attendance {
  id             String   @id @default(cuid())
  organizationId String
  sessionId      String
  studentId      String
  status         String   @default("PRESENT")
  remarks        String   @default("")
  createdAt      DateTime @default(now())

  organization Organization @relation(fields: [organizationId], references: [id])
  session      ClassSession @relation(fields: [sessionId], references: [id])
  student      Student      @relation(fields: [studentId], references: [id])

  @@unique([sessionId, studentId])
  @@index([organizationId, studentId])
  @@index([sessionId])
  @@index([studentId])
}

model StudentFeeAccount {
  id             String   @id @default(cuid())
  organizationId String
  studentId      String
  batchId        String
  totalFeePaise  Int
  discountPaise  Int      @default(0)
  netFeePaise    Int
  paidPaise      Int      @default(0)
  balancePaise   Int
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  organization Organization     @relation(fields: [organizationId], references: [id])
  student      Student          @relation(fields: [studentId], references: [id])
  batch        Batch            @relation(fields: [batchId], references: [id])
  installments FeeInstallment[]
  transactions FeeTransaction[]

  @@unique([studentId, batchId])
  @@index([organizationId, studentId])
  @@index([studentId])
  @@index([batchId])
}

model FeeInstallment {
  id             String   @id @default(cuid())
  organizationId String
  feeAccountId   String
  installmentNo  Int
  dueDate        DateTime
  amountPaise    Int
  paidPaise      Int      @default(0)
  status         String   @default("PENDING")
  createdAt      DateTime @default(now())

  organization Organization      @relation(fields: [organizationId], references: [id])
  feeAccount   StudentFeeAccount @relation(fields: [feeAccountId], references: [id])
  transactions FeeTransaction[]

  @@index([organizationId, dueDate, status])
  @@index([feeAccountId])
}

model FeeTransaction {
  id             String   @id @default(cuid())
  organizationId String
  feeAccountId   String
  installmentId  String?
  amountPaise    Int
  method         String   @default("UPI")
  receiptNumber  String
  notes          String   @default("")
  paidAt         DateTime @default(now())
  createdAt      DateTime @default(now())

  organization Organization      @relation(fields: [organizationId], references: [id])
  feeAccount   StudentFeeAccount @relation(fields: [feeAccountId], references: [id])
  installment  FeeInstallment?   @relation(fields: [installmentId], references: [id])

  @@unique([organizationId, receiptNumber])
  @@index([organizationId, paidAt])
  @@index([feeAccountId])
  @@index([installmentId])
}

model Examination {
  id             String   @id @default(cuid())
  organizationId String
  batchId        String
  title          String
  examDate       DateTime @default(now())
  maxMarks       Int      @default(100)
  passMarks      Int      @default(40)
  createdAt      DateTime @default(now())

  organization Organization        @relation(fields: [organizationId], references: [id])
  batch        Batch               @relation(fields: [batchId], references: [id])
  results      ExaminationResult[]

  @@index([organizationId, batchId])
  @@index([batchId])
}

model ExaminationResult {
  id             String   @id @default(cuid())
  organizationId String
  examId         String
  studentId      String
  marksObtained  Int      @default(0)
  isAbsent       Boolean  @default(false)
  grade          String   @default("")
  remarks        String   @default("")
  createdAt      DateTime @default(now())

  organization Organization @relation(fields: [organizationId], references: [id])
  exam         Examination  @relation(fields: [examId], references: [id])
  student      Student      @relation(fields: [studentId], references: [id])

  @@unique([examId, studentId])
  @@index([organizationId, studentId])
  @@index([examId])
  @@index([studentId])
}

model Certificate {
  id             String   @id @default(cuid())
  organizationId String
  studentId      String
  batchId        String
  certificateNo  String
  issuedAt       DateTime @default(now())
  createdAt      DateTime @default(now())

  organization Organization @relation(fields: [organizationId], references: [id])
  student      Student      @relation(fields: [studentId], references: [id])
  batch        Batch        @relation(fields: [batchId], references: [id])

  @@unique([organizationId, certificateNo])
  @@index([studentId])
  @@index([batchId])
}

// --- BUSINESS 5: RETAIL & WHOLESALE SHOPS ---

model ProductCategory {
  id             String   @id @default(cuid())
  organizationId String
  name           String
  createdAt      DateTime @default(now())

  organization Organization @relation(fields: [organizationId], references: [id])
  products     Product[]

  @@unique([organizationId, name])
}

model Product {
  id                  String   @id @default(cuid())
  organizationId      String
  categoryId          String?
  sku                 String
  barcode             String   @default("")
  name                String
  brand               String   @default("")
  unit                String   @default("PCS")
  hsnCode             String   @default("")
  taxRateBps          Int      @default(1800)
  costPricePaise      Int      @default(0)
  retailPricePaise    Int      @default(0)
  wholesalePricePaise Int      @default(0)
  trackSerial         Boolean  @default(false)
  active              Boolean  @default(true)
  createdAt           DateTime @default(now())
  updatedAt           DateTime @updatedAt

  organization       Organization           @relation(fields: [organizationId], references: [id])
  category           ProductCategory?       @relation(fields: [categoryId], references: [id])
  variants           ProductVariant[]
  inventory          Inventory[]
  movements          InventoryMovement[]
  purchaseOrderItems PurchaseOrderItem[]
  saleItems          SaleItem[]
  returnItems        SaleReturnItem[]
  warranties         WarrantyRegistration[]

  @@unique([organizationId, sku])
  @@index([organizationId, barcode])
  @@index([categoryId])
}

model ProductVariant {
  id                  String   @id @default(cuid())
  organizationId      String
  productId           String
  variantSku          String
  label               String
  costPricePaise      Int      @default(0)
  retailPricePaise    Int      @default(0)
  wholesalePricePaise Int      @default(0)
  createdAt           DateTime @default(now())

  organization Organization @relation(fields: [organizationId], references: [id])
  product      Product      @relation(fields: [productId], references: [id])

  @@unique([organizationId, variantSku])
  @@index([productId])
}

model Inventory {
  id             String   @id @default(cuid())
  organizationId String
  productId      String
  qtyOnHand      Int      @default(0)
  reorderLevel   Int      @default(5)
  updatedAt      DateTime @updatedAt

  organization Organization @relation(fields: [organizationId], references: [id])
  product      Product      @relation(fields: [productId], references: [id])

  @@unique([organizationId, productId])
  @@index([productId])
}

model InventoryMovement {
  id             String   @id @default(cuid())
  organizationId String
  productId      String
  movementType   String
  qtyDelta       Int
  balanceAfter   Int
  unitCostPaise  Int      @default(0)
  referenceType  String   @default("")
  referenceId    String   @default("")
  actor          String
  notes          String   @default("")
  createdAt      DateTime @default(now())

  organization Organization @relation(fields: [organizationId], references: [id])
  product      Product      @relation(fields: [productId], references: [id])

  @@index([organizationId, productId, createdAt])
  @@index([productId])
}

model Supplier {
  id             String   @id @default(cuid())
  organizationId String
  name           String
  phone          String   @default("")
  gstin          String   @default("")
  address        String   @default("")
  createdAt      DateTime @default(now())

  organization   Organization    @relation(fields: [organizationId], references: [id])
  purchaseOrders PurchaseOrder[]

  @@index([organizationId, name])
}

model PurchaseOrder {
  id             String    @id @default(cuid())
  organizationId String
  supplierId     String
  poNumber       String
  status         String    @default("ORDERED")
  totalPaise     Int       @default(0)
  orderedAt      DateTime  @default(now())
  receivedAt     DateTime?
  notes          String    @default("")
  createdAt      DateTime  @default(now())

  organization Organization        @relation(fields: [organizationId], references: [id])
  supplier     Supplier            @relation(fields: [supplierId], references: [id])
  items        PurchaseOrderItem[]
  receipts     GoodsReceipt[]

  @@unique([organizationId, poNumber])
  @@index([organizationId, status])
  @@index([supplierId])
}

model PurchaseOrderItem {
  id             String @id @default(cuid())
  organizationId String
  poId           String
  productId      String
  orderedQty     Int
  receivedQty    Int    @default(0)
  unitCostPaise  Int
  lineTotalPaise Int

  organization  Organization  @relation(fields: [organizationId], references: [id])
  purchaseOrder PurchaseOrder @relation(fields: [poId], references: [id])
  product       Product       @relation(fields: [productId], references: [id])

  @@index([organizationId, poId])
  @@index([poId])
  @@index([productId])
}

model GoodsReceipt {
  id             String   @id @default(cuid())
  organizationId String
  poId           String
  grnNumber      String
  receivedBy     String
  notes          String   @default("")
  receivedAt     DateTime @default(now())

  organization  Organization  @relation(fields: [organizationId], references: [id])
  purchaseOrder PurchaseOrder @relation(fields: [poId], references: [id])

  @@unique([organizationId, grnNumber])
  @@index([poId])
}

model Sale {
  id             String   @id @default(cuid())
  organizationId String
  invoiceNumber  String
  customerId     String?
  saleType       String   @default("RETAIL")
  subtotalPaise  Int      @default(0)
  discountPaise  Int      @default(0)
  taxPaise       Int      @default(0)
  totalPaise     Int      @default(0)
  paidPaise      Int      @default(0)
  cogsPaise      Int      @default(0)
  paymentMethod  String   @default("CASH")
  status         String   @default("COMPLETED")
  soldBy         String
  soldAt         DateTime @default(now())
  createdAt      DateTime @default(now())

  organization Organization           @relation(fields: [organizationId], references: [id])
  customer     Customer?              @relation(fields: [customerId], references: [id])
  items        SaleItem[]
  returns      SaleReturn[]
  warranties   WarrantyRegistration[]

  @@unique([organizationId, invoiceNumber])
  @@index([organizationId, soldAt])
  @@index([customerId])
}

model SaleItem {
  id             String @id @default(cuid())
  organizationId String
  saleId         String
  productId      String
  serialNumber   String @default("")
  quantity       Int
  unitPricePaise Int
  unitCostPaise  Int    @default(0)
  discountPaise  Int    @default(0)
  taxRateBps     Int    @default(1800)
  taxPaise       Int    @default(0)
  lineTotalPaise Int

  organization Organization @relation(fields: [organizationId], references: [id])
  sale         Sale         @relation(fields: [saleId], references: [id])
  product      Product      @relation(fields: [productId], references: [id])

  @@index([organizationId, saleId])
  @@index([saleId])
  @@index([productId])
}

model SaleReturn {
  id             String   @id @default(cuid())
  organizationId String
  saleId         String
  returnNumber   String
  refundPaise    Int
  reason         String   @default("")
  processedBy    String
  returnedAt     DateTime @default(now())

  organization Organization     @relation(fields: [organizationId], references: [id])
  sale         Sale             @relation(fields: [saleId], references: [id])
  items        SaleReturnItem[]

  @@unique([organizationId, returnNumber])
  @@index([saleId])
}

model SaleReturnItem {
  id             String @id @default(cuid())
  organizationId String
  saleReturnId   String
  productId      String
  quantity       Int
  refundPaise    Int

  organization Organization @relation(fields: [organizationId], references: [id])
  saleReturn   SaleReturn   @relation(fields: [saleReturnId], references: [id])
  product      Product      @relation(fields: [productId], references: [id])

  @@index([saleReturnId])
  @@index([productId])
}

model WarrantyRegistration {
  id             String   @id @default(cuid())
  organizationId String
  saleId         String
  productId      String
  customerId     String?
  serialNumber   String
  startsAt       DateTime @default(now())
  endsAt         DateTime
  status         String   @default("ACTIVE")
  createdAt      DateTime @default(now())

  organization Organization @relation(fields: [organizationId], references: [id])
  sale         Sale         @relation(fields: [saleId], references: [id])
  product      Product      @relation(fields: [productId], references: [id])
  customer     Customer?    @relation(fields: [customerId], references: [id])

  @@index([organizationId, serialNumber])
  @@index([saleId])
  @@index([productId])
  @@index([customerId])
}

// --- BUSINESS 6: AGENCIES & STUDIOS ---

model Lead {
  id                  String   @id @default(cuid())
  organizationId      String
  companyName         String
  contactName         String
  phone               String   @default("")
  email               String   @default("")
  source              String   @default("DIRECT")
  estimatedValuePaise Int      @default(0)
  stage               String   @default("NEW")
  notes               String   @default("")
  convertedClientId   String?
  createdAt           DateTime @default(now())
  updatedAt           DateTime @updatedAt

  organization Organization @relation(fields: [organizationId], references: [id])

  @@index([organizationId, stage])
}

model Client {
  id                 String   @id @default(cuid())
  organizationId     String
  customerId         String?
  companyName        String
  primaryContactName String
  phone              String   @default("")
  email              String   @default("")
  gstin              String   @default("")
  billingAddress     String   @default("")
  status             String   @default("ACTIVE")
  createdAt          DateTime @default(now())
  updatedAt          DateTime @updatedAt

  organization Organization    @relation(fields: [organizationId], references: [id])
  customer     Customer?       @relation(fields: [customerId], references: [id])
  projects     Project[]
  invoices     ClientInvoice[]
  retainers    Retainer[]

  @@index([organizationId, status])
  @@index([customerId])
}

model Project {
  id             String    @id @default(cuid())
  organizationId String
  clientId       String
  code           String
  name           String
  billingModel   String    @default("FIXED_PRICE")
  status         String    @default("ACTIVE")
  budgetPaise    Int       @default(0)
  startDate      DateTime  @default(now())
  dueDate        DateTime?
  notes          String    @default("")
  createdAt      DateTime  @default(now())
  updatedAt      DateTime  @updatedAt

  organization Organization       @relation(fields: [organizationId], references: [id])
  client       Client             @relation(fields: [clientId], references: [id])
  members      ProjectMember[]
  milestones   ProjectMilestone[]
  tasks        ProjectTask[]
  timeEntries  TimeEntry[]
  deliverables Deliverable[]
  invoices     ClientInvoice[]
  retainers    Retainer[]
  expenses     ProjectExpense[]

  @@unique([organizationId, code])
  @@index([organizationId, status])
  @@index([clientId])
}

model ProjectMember {
  id              String   @id @default(cuid())
  organizationId  String
  projectId       String
  staffId         String
  projectRole     String   @default("Contributor")
  hourlyCostPaise Int      @default(0)
  hourlyBillPaise Int      @default(0)
  createdAt       DateTime @default(now())

  organization Organization @relation(fields: [organizationId], references: [id])
  project      Project      @relation(fields: [projectId], references: [id])
  staff        StaffMember  @relation(fields: [staffId], references: [id])

  @@unique([projectId, staffId])
  @@index([projectId])
  @@index([staffId])
}

model ProjectMilestone {
  id             String    @id @default(cuid())
  organizationId String
  projectId      String
  title          String
  sequence       Int       @default(1)
  dueDate        DateTime?
  amountPaise    Int       @default(0)
  status         String    @default("PENDING")
  createdAt      DateTime  @default(now())

  organization Organization    @relation(fields: [organizationId], references: [id])
  project      Project         @relation(fields: [projectId], references: [id])
  tasks        ProjectTask[]
  deliverables Deliverable[]
  invoices     ClientInvoice[]

  @@index([organizationId, projectId, sequence])
  @@index([projectId])
}

model ProjectTask {
  id             String    @id @default(cuid())
  organizationId String
  projectId      String
  milestoneId    String?
  assigneeId     String?
  title          String
  description    String    @default("")
  priority       String    @default("NORMAL")
  status         String    @default("TODO")
  dueDate        DateTime?
  estimatedMins  Int       @default(60)
  createdAt      DateTime  @default(now())
  updatedAt      DateTime  @updatedAt

  organization Organization      @relation(fields: [organizationId], references: [id])
  project      Project           @relation(fields: [projectId], references: [id])
  milestone    ProjectMilestone? @relation(fields: [milestoneId], references: [id])
  assignee     StaffMember?      @relation(fields: [assigneeId], references: [id])
  timeEntries  TimeEntry[]

  @@index([organizationId, projectId, status])
  @@index([projectId])
  @@index([milestoneId])
  @@index([assigneeId])
}

model TimeEntry {
  id              String   @id @default(cuid())
  organizationId  String
  projectId       String
  taskId          String?
  staffId         String
  workDate        DateTime @default(now())
  durationMins    Int
  isBillable      Boolean  @default(true)
  hourlyCostPaise Int      @default(0)
  hourlyBillPaise Int      @default(0)
  notes           String   @default("")
  invoicedId      String?
  createdAt       DateTime @default(now())

  organization Organization @relation(fields: [organizationId], references: [id])
  project      Project      @relation(fields: [projectId], references: [id])
  task         ProjectTask? @relation(fields: [taskId], references: [id])
  staff        StaffMember  @relation(fields: [staffId], references: [id])

  @@index([organizationId, projectId, workDate])
  @@index([projectId])
  @@index([taskId])
  @@index([staffId])
}

model Deliverable {
  id             String   @id @default(cuid())
  organizationId String
  projectId      String
  milestoneId    String?
  title          String
  version        Int      @default(1)
  filePath       String   @default("")
  externalUrl    String   @default("")
  status         String   @default("SUBMITTED")
  createdAt      DateTime @default(now())

  organization Organization          @relation(fields: [organizationId], references: [id])
  project      Project               @relation(fields: [projectId], references: [id])
  milestone    ProjectMilestone?     @relation(fields: [milestoneId], references: [id])
  approvals    DeliverableApproval[]

  @@index([organizationId, projectId, status])
  @@index([projectId])
  @@index([milestoneId])
}

model DeliverableApproval {
  id             String   @id @default(cuid())
  organizationId String
  deliverableId  String
  decision       String
  feedback       String   @default("")
  decidedBy      String
  decidedAt      DateTime @default(now())

  organization Organization @relation(fields: [organizationId], references: [id])
  deliverable  Deliverable  @relation(fields: [deliverableId], references: [id])

  @@index([deliverableId])
}

model ClientInvoice {
  id             String   @id @default(cuid())
  organizationId String
  clientId       String
  projectId      String?
  milestoneId    String?
  invoiceNumber  String
  subtotalPaise  Int
  taxPaise       Int      @default(0)
  totalPaise     Int
  paidPaise      Int      @default(0)
  status         String   @default("ISSUED")
  issuedAt       DateTime @default(now())
  dueAt          DateTime
  createdAt      DateTime @default(now())

  organization Organization      @relation(fields: [organizationId], references: [id])
  client       Client            @relation(fields: [clientId], references: [id])
  project      Project?          @relation(fields: [projectId], references: [id])
  milestone    ProjectMilestone? @relation(fields: [milestoneId], references: [id])

  @@unique([organizationId, invoiceNumber])
  @@index([organizationId, status])
  @@index([clientId])
  @@index([projectId])
  @@index([milestoneId])
}

model Retainer {
  id              String   @id @default(cuid())
  organizationId  String
  clientId        String
  projectId       String?
  monthlyFeePaise Int
  includedHours   Int      @default(0)
  billingDay      Int      @default(1)
  active          Boolean  @default(true)
  createdAt       DateTime @default(now())

  organization Organization @relation(fields: [organizationId], references: [id])
  client       Client       @relation(fields: [clientId], references: [id])
  project      Project?     @relation(fields: [projectId], references: [id])

  @@index([organizationId, active])
  @@index([clientId])
  @@index([projectId])
}

model ProjectExpense {
  id             String   @id @default(cuid())
  organizationId String
  projectId      String
  category       String   @default("SOFTWARE")
  description    String
  amountPaise    Int
  isBillable     Boolean  @default(false)
  incurredAt     DateTime @default(now())
  createdAt      DateTime @default(now())

  organization Organization @relation(fields: [organizationId], references: [id])
  project      Project      @relation(fields: [projectId], references: [id])

  @@index([organizationId, projectId])
  @@index([projectId])
}
`;

function upgradeSchemaText(raw: string): string {
  // Always strip previous extension block if present so this script is idempotent
  const marker = "// ============================================================================";
  let s = raw.split(marker)[0];

  // Clean up any partial relation lines from previous run
  s = s.replace(
    /  communications\s+CommunicationLog\[\]\r?\n  warranties[\s\S]*?agencyClients\s+Client\[\]/,
    "  communications CommunicationLog[]",
  );
  s = s.replace(
    /  auditLogs\s+AuditLog\[\]\r?\n  branches[\s\S]*?projectExpenses\s+ProjectExpense\[\]/,
    "  auditLogs      AuditLog[]",
  );
  s = s.replace(/\r?\n  branchAccess BranchAccess\[\]/g, "");
  s = s.replace(/\r?\n  identifiers  DeviceIdentifier\[\]/g, "");
  s = s.replace(
    /  jobCosts\s+JobCost\[\]\r?\n  diagnostics[\s\S]*?timeEntries\s+TimeEntry\[\]/,
    "  jobCosts            JobCost[]",
  );
  s = s.replace(
    /  communications\s+CommunicationLog\[\]\r?\n  diagnostics[\s\S]*?serviceMaterials\s+ServiceMaterial\[\]/,
    "  communications CommunicationLog[]",
  );
  s = s.replace(/\r?\n  schedules    MaintenanceSchedule\[\]/g, "");

  // 1. Add businessCategory, businessSubtype, and relations to Organization
  s = s.replace(
    /model Organization \{([\s\S]*?)  auditLogs      AuditLog\[\]\r?\n\}/,
    (match) => {
      let updated = match;
      if (!updated.includes("businessCategory")) {
        updated = updated.replace(
          /template\s+String\s+@default\("REPAIR"\)/,
          `template         String   @default("REPAIR")\n  businessCategory String   @default("REPAIR")\n  businessSubtype  String   @default("")`,
        );
      }
      updated = updated.replace(
        /  auditLogs      AuditLog\[\]/,
        `  auditLogs      AuditLog[]
  branches             Branch[]
  branchAccessGrants   BranchAccess[]
  modules              OrganizationModule[]
  paymentAllocations   PaymentAllocation[]
  deviceIdentifiers    DeviceIdentifier[]
  repairDiagnostics    RepairDiagnostic[]
  spareParts           SparePart[]
  repairParts          RepairPart[]
  warranties           Warranty[]
  warrantyClaims       WarrantyClaim[]
  serviceChecklists    ServiceChecklist[]
  checklistItems       ChecklistItem[]
  maintenanceSchedules MaintenanceSchedule[]
  serviceMaterials     ServiceMaterial[]
  salonServices        SalonService[]
  stylistProfiles      StylistProfile[]
  appointments         Appointment[]
  appointmentServices  AppointmentService[]
  servicePackages      ServicePackage[]
  packageRedemptions   PackageRedemption[]
  commissions          Commission[]
  students             Student[]
  courses              Course[]
  batches              Batch[]
  batchEnrollments     BatchEnrollment[]
  classSessions        ClassSession[]
  attendances          Attendance[]
  studentFeeAccounts   StudentFeeAccount[]
  feeInstallments      FeeInstallment[]
  feeTransactions      FeeTransaction[]
  examinations         Examination[]
  examinationResults   ExaminationResult[]
  certificates         Certificate[]
  productCategories    ProductCategory[]
  products             Product[]
  productVariants      ProductVariant[]
  inventories          Inventory[]
  inventoryMovements   InventoryMovement[]
  suppliers            Supplier[]
  purchaseOrders       PurchaseOrder[]
  purchaseOrderItems   PurchaseOrderItem[]
  goodsReceipts        GoodsReceipt[]
  sales                Sale[]
  saleItems            SaleItem[]
  saleReturns          SaleReturn[]
  saleReturnItems      SaleReturnItem[]
  warrantyRegs         WarrantyRegistration[]
  leads                Lead[]
  clients              Client[]
  projects             Project[]
  projectMembers       ProjectMember[]
  projectMilestones    ProjectMilestone[]
  projectTasks         ProjectTask[]
  timeEntries          TimeEntry[]
  deliverables         Deliverable[]
  deliverableApprovals DeliverableApproval[]
  clientInvoices       ClientInvoice[]
  retainers            Retainer[]
  projectExpenses      ProjectExpense[]`,
      );
      return updated;
    },
  );

  // 2. Add branchAccess to OrganizationMember
  s = s.replace(
    /model OrganizationMember \{([\s\S]*?)  organization Organization @relation\(fields: \[organizationId\], references: \[id\]\)/,
    `model OrganizationMember {$1  organization Organization   @relation(fields: [organizationId], references: [id])\n  branchAccess BranchAccess[]`,
  );

  // 3. Add relations specifically to Customer
  s = s.replace(
    /model Customer \{([\s\S]*?)  communications CommunicationLog\[\]/,
    `model Customer {$1  communications       CommunicationLog[]
  warranties           Warranty[]
  maintenanceSchedules MaintenanceSchedule[]
  appointments         Appointment[]
  packageRedemptions   PackageRedemption[]
  sales                Sale[]
  warrantyRegs         WarrantyRegistration[]
  agencyClients        Client[]`,
  );

  // 4. Add identifiers relation to Asset
  s = s.replace(
    /model Asset \{([\s\S]*?)  contracts    ServiceContract\[\]/,
    `model Asset {$1  contracts    ServiceContract[]\n  identifiers  DeviceIdentifier[]`,
  );

  // 5. Add relations to StaffMember
  s = s.replace(
    /model StaffMember \{([\s\S]*?)  (?:jobCosts|costs)\s+JobCost\[\]/,
    `model StaffMember {$1  jobCosts            JobCost[]
  diagnostics         RepairDiagnostic[]
  stylistProfile      StylistProfile?
  appointments        Appointment[]
  appointmentServices AppointmentService[]
  commissions         Commission[]
  batches             Batch[]
  classSessions       ClassSession[]
  projectMemberships  ProjectMember[]
  assignedTasks       ProjectTask[]
  timeEntries         TimeEntry[]`,
  );

  // 6. Add relations specifically to WorkOrder
  s = s.replace(
    /model WorkOrder \{([\s\S]*?)  communications CommunicationLog\[\]/,
    `model WorkOrder {$1  communications    CommunicationLog[]
  diagnostics       RepairDiagnostic[]
  repairParts       RepairPart[]
  warrantyRecord    Warranty?
  serviceChecklists ServiceChecklist[]
  serviceMaterials  ServiceMaterial[]`,
  );

  // 7. Add schedules to ServiceContract
  s = s.replace(
    /model ServiceContract \{([\s\S]*?)  asset        Asset\?       @relation\(fields: \[assetId\], references: \[id\]\)/,
    `model ServiceContract {$1  asset        Asset?                @relation(fields: [assetId], references: [id])\n  schedules    MaintenanceSchedule[]`,
  );

  return s.trimEnd() + "\n" + DOMAIN_MODELS_PRISMA;
}

const files = [
  "prisma/schema.postgresql.prisma",
  "prisma/schema.prisma",
  "backups/pre-m4-20261125/schema.prisma",
];

const cleanBase20 = fs.readFileSync("backups/phase2-20261114-143455/schema.prisma", "utf8");

for (const rel of files) {
  const full = path.resolve(process.cwd(), rel);
  let seed = cleanBase20
    .replace(
      /ticketPrefix\s+String\s+@default\("BF"\)/,
      'ticketPrefix  String   @default("BF")\n  nextTicketSeq Int      @default(1000)',
    )
    .replace(
      /paidAt\s+DateTime\s+@default\(now\(\)\)/,
      'idempotencyKey String?\n  paidAt         DateTime  @default(now())',
    )
    .replace(
      /@@index\(\[organizationId, workOrderId\]\)\r?\n\s*@@index\(\[organizationId, customerId\]\)\r?\n\s*@@index\(\[organizationId, technicianId, method\]\)/,
      '@@unique([organizationId, idempotencyKey])\n  @@index([organizationId, workOrderId])\n  @@index([organizationId, customerId])\n  @@index([organizationId, technicianId, method])',
    );
  if (!rel.includes("pre-m4")) {
    seed = seed.replace(
      'provider = "sqlite"',
      'provider  = "postgresql"\n  directUrl = env("DIRECT_URL")',
    );
  }
  const upgraded = upgradeSchemaText(seed);
  fs.writeFileSync(full, upgraded, "utf8");
  console.log(`Updated ${rel}`);
}
