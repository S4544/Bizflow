import { describe, expect, it } from "vitest";
import { db } from "@/server/db/client";
import { organizationService } from "@/server/services/organization.service";
import { workOrderService } from "@/server/services/work-order.service";
import { customerService } from "@/server/services/customer.service";
import {
  agencyDomainService,
  coachingDomainService,
  homeServicesDomainService,
  repairDomainService,
  retailDomainService,
  salonDomainService,
} from "@/server/services/multibusiness.service";
import type { RequestContext } from "@/server/context";

describe("Multi-Business SaaS Platform — End-to-End Integration Across All 6 Business Categories & Tenant Isolation", () => {
  it("1. provisions 6-category onboarding with main Branch, BranchAccess, default OrganizationModules, and non-destructive category switching", async () => {
    const org = await organizationService.createForUser("user-mb-onboarding", "Aarav Mehta", {
      businessName: "Mehta Multi-Business Group",
      ownerName: "Aarav Mehta",
      phone: "9811122233",
      city: "Pune",
      businessCategory: "REPAIR",
      businessSubtype: "Mobile & Laptop Repair Center",
      branchName: "FC Road Flagship Branch",
      ticketPrefix: "MMG",
    });

    expect(org.businessCategory).toBe("REPAIR");
    expect(org.businessSubtype).toBe("Mobile & Laptop Repair Center");

    const ctx: RequestContext = {
      organizationId: org.id,
      userId: "user-mb-onboarding",
      actor: "Aarav Mehta",
      role: "OWNER",
      membershipId: null,
    };

    const branches = await organizationService.listBranches(ctx);
    expect(branches).toHaveLength(1);
    expect(branches[0]!.name).toBe("FC Road Flagship Branch");
    expect(branches[0]!.isMain).toBe(true);

    const modules = await organizationService.listModules(ctx);
    const enabledKeys = modules.filter((m) => m.enabled).map((m) => m.moduleKey);
    expect(enabledKeys).toContain("repair_diagnostics");
    expect(enabledKeys).toContain("spare_parts");

    // Non-destructive category switch to SALON enables SALON modules while preserving historical REPAIR modules
    await organizationService.switchBusinessCategory(ctx, {
      businessCategory: "SALON",
      businessSubtype: "Unisex Hair & Beauty Studio",
    });

    const switchedOrg = await db.organization.findUniqueOrThrow({ where: { id: org.id } });
    expect(switchedOrg.businessCategory).toBe("SALON");
    expect(switchedOrg.template).toBe("REPAIR");

    const modulesAfter = await organizationService.listModules(ctx);
    const enabledAfter = modulesAfter.filter((m) => m.enabled).map((m) => m.moduleKey);
    expect(enabledAfter).toContain("salon_appointments");
    expect(enabledAfter).toContain("repair_diagnostics");
  });

  it("2. BUSINESS 1 (REPAIR) & BUSINESS 2 (HOME_SERVICES) — spare parts inventory, consumption on repair tickets, diagnostics, site checklists, and AMC schedules", async () => {
    const org = await organizationService.createForUser("user-mb-repair", "Rohan Joshi", {
      businessName: "Joshi Tech & Home Care",
      ownerName: "Rohan Joshi",
      phone: "9822233344",
      city: "Mumbai",
      businessCategory: "REPAIR",
      ticketPrefix: "JTH",
    });

    const ctx: RequestContext = {
      organizationId: org.id,
      userId: "user-mb-repair",
      actor: "Rohan Joshi",
      role: "OWNER",
      membershipId: null,
    };

    const customer = await customerService.create(ctx, {
      fullName: "Vikram Desai",
      phone: "9820098200",
      address: "Bandra West, Mumbai",
    });

    const wo = await workOrderService.create(ctx, {
      customerId: customer.id,
      title: "iPhone 14 Pro OLED Display + RO Annual Check",
      reportedIssue: "Cracked screen after drop",
      workMode: "IN_SHOP",
      template: "REPAIR",
      priority: "HIGH",
      agreedAmount: "8500",
    });

    // Spare part creation & consumption
    const part = await repairDomainService.createSparePart(ctx, {
      sku: "IP14P-OLED",
      name: "iPhone 14 Pro Original OLED Assembly",
      compatibleModels: "iPhone 14 Pro",
      costPrice: "4200",
      sellingPrice: "6500",
      stockQty: 5,
      minStockQty: 2,
    });
    expect(part.stockQty).toBe(5);
    expect(part.costPaise).toBe(420_000);

    const consumed = await repairDomainService.consumeSparePartOnTicket(ctx, {
      workOrderId: wo.id,
      sparePartId: part.id,
      quantity: 1,
    });
    expect(consumed.unitCostPaise).toBe(420_000);
    expect(consumed.totalPricePaise).toBe(650_000);

    const updatedPart = await db.sparePart.findUniqueOrThrow({ where: { id: part.id } });
    expect(updatedPart.stockQty).toBe(4);

    // Device diagnostic
    const diag = await repairDomainService.recordDiagnostic(ctx, {
      workOrderId: wo.id,
      imei1: "359876109922110",
      passcodeHint: "1234",
      findings: "OLED panel shattered; FaceID sensors intact",
      recommendedAction: "Replace OLED display assembly",
      estimatedParts: "6500",
      estimatedLabor: "1000",
    });
    expect(diag.estimatedPartsPaise).toBe(650_000);
    expect(diag.estimatedLaborPaise).toBe(100_000);

    // Home Services: Checklist submission & AMC Contract with auto-scheduled visits
    const checklist = await homeServicesDomainService.submitServiceChecklist(ctx, {
      workOrderId: wo.id,
      templateType: "RO_SERVICE",
      items: [
        { label: "Sediment Filter Replaced", passed: true, readingValue: "OK", unit: "status" },
        { label: "Membrane Output Checked", passed: true, readingValue: "62", unit: "ppm" },
      ],
    });
    const checklistItemsCount = await db.checklistItem.count({
      where: { organizationId: org.id, checklistId: checklist.id },
    });
    expect(checklistItemsCount).toBe(2);

    const amc = await homeServicesDomainService.createAmcContract(ctx, {
      customerId: customer.id,
      kind: "AMC",
      durationMonths: 12,
      visitsCount: 3,
      amount: "3600",
      notes: "Comprehensive 3-visit RO AMC",
    });
    expect(amc.amountPaise).toBe(360_000);
    const schedulesCount = await db.maintenanceSchedule.count({
      where: { organizationId: org.id, contractId: amc.id },
    });
    expect(schedulesCount).toBe(3);
  });

  it("3. BUSINESS 3 (SALON) — service catalog, appointment POS checkout, automatic stylist commission, and prepaid package creation", async () => {
    const org = await organizationService.createForUser("user-mb-salon", "Neha Kapoor", {
      businessName: "Aura Luxe Salon & Spa",
      ownerName: "Neha Kapoor",
      phone: "9833344455",
      city: "Bengaluru",
      businessCategory: "SALON",
      ticketPrefix: "ALS",
    });

    const ctx: RequestContext = {
      organizationId: org.id,
      userId: "user-mb-salon",
      actor: "Neha Kapoor",
      role: "OWNER",
      membershipId: null,
    };

    const client = await customerService.create(ctx, {
      fullName: "Ananya Rao",
      phone: "9845011223",
    });

    const stylist = await db.staffMember.create({
      data: {
        organizationId: org.id,
        name: "Kabir Verma",
        phone: "9845099887",
        role: "TECHNICIAN",
      },
    });

    const svc = await salonDomainService.createSalonService(ctx, {
      code: "KSR-90",
      name: "Keratin Smoothing Ritual",
      categoryName: "Hair Treatments",
      durationMins: 90,
      price: "3500",
      taxRateBps: 0,
      defaultCommissionBps: 2000, // 20% stylist commission
    });

    const appt = await salonDomainService.createAppointment(ctx, {
      customerId: client.id,
      primaryStylistId: stylist.id,
      serviceIds: [svc.id],
      scheduledStart: "2026-06-15T11:00:00.000Z",
      discount: "500",
      paymentMethod: "UPI",
      markCompletedAndPaid: true,
    });

    expect(appt.status).toBe("COMPLETED");
    expect(appt.subtotalPaise).toBe(350_000);
    expect(appt.discountPaise).toBe(50_000);
    expect(appt.totalPaise).toBe(300_000);

    // Verify stylist commission (20% of ₹3,000 net = ₹600 = 60,000 paise)
    const commissions = await db.commission.findMany({
      where: { organizationId: org.id, appointmentId: appt.id },
    });
    expect(commissions).toHaveLength(1);
    expect(commissions[0]!.commissionPaise).toBe(60_000);

    // Prepaid service package
    const pkg = await salonDomainService.createServicePackage(ctx, {
      name: "Bridal Glow 4-Session Package",
      totalSessions: 4,
      price: "12000",
      validityDays: 180,
    });
    expect(pkg.totalSessions).toBe(4);
    expect(pkg.pricePaise).toBe(1_200_000);
  });

  it("4. BUSINESS 4 (COACHING) — course, batch, student admission, exact installment schedule, attendance, fee collection, exam results, and fee-gated certificate issuance", async () => {
    const org = await organizationService.createForUser("user-mb-coaching", "Dr. Suresh Iyer", {
      businessName: "Apex IIT-JEE & Coding Academy",
      ownerName: "Dr. Suresh Iyer",
      phone: "9844455566",
      city: "Hyderabad",
      businessCategory: "COACHING",
      ticketPrefix: "APX",
    });

    const ctx: RequestContext = {
      organizationId: org.id,
      userId: "user-mb-coaching",
      actor: "Dr. Suresh Iyer",
      role: "OWNER",
      membershipId: null,
    };

    const course = await coachingDomainService.createCourse(ctx, {
      code: "FSWD-2026",
      name: "Full-Stack Web Engineering Bootcamp",
      durationWeeks: 24,
      defaultFee: "30000",
    });

    const batch = await coachingDomainService.createBatch(ctx, {
      courseId: course.id,
      code: "FSWD-MORN-A",
      name: "Morning Cohort A",
      scheduleSummary: "Mon-Fri 8:00 AM - 10:00 AM",
      capacity: 30,
    });

    const { student } = await coachingDomainService.admitStudent(ctx, {
      rollNumber: "APX-2026-001",
      fullName: "Siddharth Nair",
      phone: "9849012345",
      guardianName: "Raghavan Nair",
      guardianPhone: "9849054321",
      batchId: batch.id,
      totalFee: "30000",
      discount: "3000", // Net fee = ₹27,000 across 2 installments of ₹13,500
      installmentCount: 2,
    });

    const feeAccount = await db.studentFeeAccount.findFirstOrThrow({
      where: { organizationId: org.id, studentId: student.id },
      include: { installments: { orderBy: { installmentNo: "asc" } } },
    });
    expect(feeAccount.netFeePaise).toBe(2_700_000);
    expect(feeAccount.balancePaise).toBe(2_700_000);
    expect(feeAccount.installments).toHaveLength(2);

    // Certificate issuance MUST be blocked while balancePaise > 0
    await expect(
      coachingDomainService.issueCertificate(ctx, student.id, batch.id),
    ).rejects.toThrow(/pending fee balance/i);

    // Mark batch attendance & record exam results
    const session = await coachingDomainService.markBatchAttendance(ctx, {
      batchId: batch.id,
      topicCovered: "TypeScript Strict Mode & Domain Architecture",
      entries: [{ studentId: student.id, status: "PRESENT" }],
    });
    expect(session.id).toBeTruthy();

    const exam = await coachingDomainService.recordExamWithResults(ctx, {
      batchId: batch.id,
      title: "Module 1 Assessment",
      maxMarks: 100,
      passMarks: 40,
      results: [{ studentId: student.id, marksObtained: 94, isAbsent: false }],
    });
    expect(exam.id).toBeTruthy();

    // Pay both fee installments in full
    for (const inst of feeAccount.installments) {
      await coachingDomainService.collectFeeInstallment(ctx, {
        installmentId: inst.id,
        amount: "13500",
        method: "UPI",
      });
    }

    // Now certificate issuance succeeds!
    const cert = await coachingDomainService.issueCertificate(ctx, student.id, batch.id);
    expect(cert.certificateNo).toContain("CERT-");
  });

  it("5. BUSINESS 5 (RETAIL) — SKU inventory ledger, purchase order goods receipt, POS GST sale, warranty registration, sale return restock, and negative-stock protection", async () => {
    const org = await organizationService.createForUser("user-mb-retail", "Manish Agarwal", {
      businessName: "Agarwal Electronics & Hardware Mart",
      ownerName: "Manish Agarwal",
      phone: "9855566677",
      city: "Jaipur",
      businessCategory: "RETAIL",
      ticketPrefix: "AEH",
    });

    const ctx: RequestContext = {
      organizationId: org.id,
      userId: "user-mb-retail",
      actor: "Manish Agarwal",
      role: "OWNER",
      membershipId: null,
    };

    const product = await retailDomainService.createProduct(ctx, {
      sku: "UPS-APC-1100",
      barcode: "8901234567890",
      name: "APC Back-UPS 1100VA",
      categoryName: "Power Backup",
      brand: "APC",
      unit: "PCS",
      hsnCode: "8504",
      taxRateBps: 1800,
      costPrice: "4500",
      retailPrice: "6200",
      initialStockQty: 5,
      reorderLevel: 2,
      trackSerial: true,
    });

    const supplier = await retailDomainService.createSupplier(ctx, {
      name: "Schneider Electric India",
      phone: "9810011223",
      gstin: "08AAACS1234A1Z5",
    });

    // Receive PO (+3 units -> total 8 on hand)
    await retailDomainService.receivePurchaseOrder(ctx, {
      supplierId: supplier.id,
      productId: product.id,
      quantity: 3,
      unitCost: "4500",
    });

    const invAfterPo = await db.inventory.findFirstOrThrow({
      where: { organizationId: org.id, productId: product.id },
    });
    expect(invAfterPo.qtyOnHand).toBe(8);

    // Reject POS sale exceeding available stock (trying to sell 20 when 8 on hand)
    await expect(
      retailDomainService.createPosSale(ctx, {
        paymentMethod: "CASH",
        items: [{ productId: product.id, quantity: 20, discount: "0" }],
      }),
    ).rejects.toThrow(/Insufficient stock/i);

    // Valid POS sale (2 units with serial number & 24-month warranty)
    const sale = await retailDomainService.createPosSale(ctx, {
      paymentMethod: "UPI",
      warrantyMonths: 24,
      items: [
        {
          productId: product.id,
          quantity: 2,
          discount: "400",
          serialNumber: "APC-SN-2026-0091",
        },
      ],
    });
    expect(sale.status).toBe("COMPLETED");

    const invAfterSale = await db.inventory.findFirstOrThrow({
      where: { organizationId: org.id, productId: product.id },
    });
    expect(invAfterSale.qtyOnHand).toBe(6);

    // Verify warranty registration was created automatically for serialized product
    const warrantyReg = await db.warrantyRegistration.findFirst({
      where: { organizationId: org.id, saleId: sale.id, productId: product.id },
    });
    expect(warrantyReg?.serialNumber).toBe("APC-SN-2026-0091");

    // Process 1-unit sale return -> restocks inventory back to 7
    await retailDomainService.createSaleReturn(ctx, {
      saleId: sale.id,
      productId: product.id,
      quantity: 1,
      reason: "Customer exchanged for higher VA model",
    });

    const invAfterReturn = await db.inventory.findFirstOrThrow({
      where: { organizationId: org.id, productId: product.id },
    });
    expect(invAfterReturn.qtyOnHand).toBe(7);
  });

  it("6. BUSINESS 6 (AGENCY) & Cross-Tenant Isolation — leads, clients, projects, tasks, billable time logs, deliverables approval, invoicing, and strict tenant isolation", async () => {
    const orgA = await organizationService.createForUser("user-mb-agency-a", "Tara Sharma", {
      businessName: "Studio Verve Creative Agency",
      ownerName: "Tara Sharma",
      phone: "9866677788",
      city: "New Delhi",
      businessCategory: "AGENCY",
      ticketPrefix: "SVC",
    });

    const orgB = await organizationService.createForUser("user-mb-agency-b", "Karan Malhotra", {
      businessName: "Other Tenant Studio",
      ownerName: "Karan Malhotra",
      phone: "9877788899",
      city: "Pune",
      businessCategory: "AGENCY",
      ticketPrefix: "OTS",
    });

    const ctxA: RequestContext = {
      organizationId: orgA.id,
      userId: "user-mb-agency-a",
      actor: "Tara Sharma",
      role: "OWNER",
      membershipId: null,
    };

    const ctxB: RequestContext = {
      organizationId: orgB.id,
      userId: "user-mb-agency-b",
      actor: "Karan Malhotra",
      role: "OWNER",
      membershipId: null,
    };

    const staffA = await db.staffMember.create({
      data: {
        organizationId: orgA.id,
        name: "Devika Sen",
        phone: "9811011220",
        role: "STAFF",
      },
    });

    await agencyDomainService.createLead(ctxA, {
      contactName: "Aditi Sen",
      companyName: "Lumina FinTech",
      phone: "9811098110",
      estimatedValue: "250000",
      stage: "PROPOSAL_SENT",
    });

    const client = await agencyDomainService.createClient(ctxA, {
      companyName: "Lumina FinTech Pvt Ltd",
      primaryContactName: "Aditi Sen",
      phone: "9811098110",
    });

    const project = await agencyDomainService.createProject(ctxA, {
      clientId: client.id,
      code: "PRJ-LUM-01",
      name: "Lumina Design System & Web Relaunch",
      billingModel: "MILESTONE",
      budget: "250000",
      milestoneTitle: "Phase 1 — Brand Strategy & Figma System",
      milestoneAmount: "100000",
    });

    const task = await agencyDomainService.createProjectTask(ctxA, {
      projectId: project.id,
      title: "Design High-Contrast Editorial UI Tokens",
      priority: "HIGH",
      estimatedMins: 1200,
    });
    expect(task.projectId).toBe(project.id);

    const timeEntry = await agencyDomainService.logTimeEntry(ctxA, {
      projectId: project.id,
      taskId: task.id,
      staffId: staffA.id,
      notes: "Token architecture & responsive layout specs",
      durationMins: 240, // 4 hours
      isBillable: true,
      hourlyBill: "3000", // ₹3,000/hr -> ₹12,000 billable
      hourlyCost: "1200", // ₹1,200/hr -> ₹4,800 internal cost
    });
    expect(timeEntry.hourlyBillPaise).toBe(300_000);
    expect(timeEntry.hourlyCostPaise).toBe(120_000);

    const deliverable = await agencyDomainService.submitDeliverable(ctxA, {
      projectId: project.id,
      title: "Figma Component Library v1",
      externalUrl: "https://figma.com/file/lumina-v1",
    });

    const approval = await agencyDomainService.decideDeliverable(ctxA, {
      deliverableId: deliverable.id,
      decision: "APPROVED",
      feedback: "Approved by Aditi Sen without revisions",
    });
    expect(approval.decision).toBe("APPROVED");

    const invoice = await agencyDomainService.createClientInvoice(ctxA, {
      clientId: client.id,
      projectId: project.id,
      subtotal: "100000",
      taxRateBps: 1800,
      markPaid: true,
    });
    expect(invoice.totalPaise).toBe(11_800_000); // ₹1,00,000 + 18% GST = ₹1,18,000

    const overviewA = await agencyDomainService.getOverview(ctxA);
    expect(overviewA.projects).toHaveLength(1);
    expect(overviewA.projects[0]!.invoicedPaise).toBe(11_800_000);
    expect(overviewA.projects[0]!.profitability.laborCostPaise).toBe(480_000);

    // Cross-organization isolation check: Org B sees 0 projects, 0 leads, and cannot approve Org A's deliverables
    const overviewB = await agencyDomainService.getOverview(ctxB);
    expect(overviewB.projects).toHaveLength(0);
    expect(overviewB.leads).toHaveLength(0);

    await expect(
      agencyDomainService.decideDeliverable(ctxB, {
        deliverableId: deliverable.id,
        decision: "CHANGES_REQUESTED",
        feedback: "Cross-tenant attempt",
      }),
    ).rejects.toThrow();
  });
});
