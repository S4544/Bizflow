import type { PrismaClient } from "@prisma/client";

/**
 * Demo seed. All dates are relative to "now" so alerts and dashboard figures stay meaningful.
 * Money is integer paise. Uses plain Prisma (no server-only imports) so it runs under tsx.
 */
const DAY = 86_400_000;
const HOUR = 3_600_000;

export async function seedDemoData(db: PrismaClient, opts: { reset?: boolean; now?: Date } = {}) {
  const now = opts.now ?? new Date();
  const ago = (days: number, hours = 0) => new Date(now.getTime() - days * DAY - hours * HOUR);
  const ahead = (days: number) => new Date(now.getTime() + days * DAY);
  const rs = (rupees: number) => rupees * 100;

  let org = await db.organization.findFirst({ orderBy: { createdAt: "asc" } });
  if (org && !opts.reset) return { seeded: false, organizationId: org.id };

  if (org) {
    // Explicit, confirmed reset: remove business records but keep the organization and the AuditLog.
    const where = { organizationId: org.id };
    await db.$transaction([
      db.communicationLog.deleteMany({ where }),
      db.aIIntakeDraft.deleteMany({ where }),
      db.alert.deleteMany({ where }),
      db.cashSettlement.deleteMany({ where }),
      db.jobCost.deleteMany({ where }),
      db.payment.deleteMany({ where }),
      db.customerApproval.deleteMany({ where }),
      db.workOrderEvidence.deleteMany({ where }),
      db.workOrderEvent.deleteMany({ where }),
      db.scheduledVisit.deleteMany({ where }),
      db.workOrder.deleteMany({ where }),
      db.serviceContract.deleteMany({ where }),
      db.asset.deleteMany({ where }),
      db.site.deleteMany({ where }),
      db.customer.deleteMany({ where }),
      db.staffMember.deleteMany({ where }),
      db.businessProfile.deleteMany({ where }),
    ]);
    org = await db.organization.update({ where: { id: org.id }, data: { name: "SmartFix Mobile & Laptop Care", template: "REPAIR", ticketPrefix: "SF" } });
  } else {
    org = await db.organization.create({ data: { name: "SmartFix Mobile & Laptop Care", template: "REPAIR", ticketPrefix: "SF" } });
  }
  const organizationId = org.id;
  const o = { organizationId };

  await db.organizationMember.upsert({
    where: { organizationId_userRef: { organizationId, userRef: "demo-owner" } },
    create: { ...o, userRef: "demo-owner", role: "OWNER" },
    update: {},
  });
  await db.businessProfile.create({
    data: { ...o, businessName: org.name, ownerName: "Rajesh Kulkarni", phone: "9822000111", email: "owner@smartfix.example", address: "Shop 12, FC Road", city: "Pune", state: "Maharashtra" },
  });

  const staff = async (name: string, role: string, phone: string, joinedDaysAgo: number) =>
    db.staffMember.create({ data: { ...o, name, role, phone, joiningDate: ago(joinedDaysAgo) } });
  const owner = await staff("Rajesh Kulkarni", "OWNER", "9822000111", 900);
  const manager = await staff("Anita Deshmukh", "MANAGER", "9822000222", 500);
  const imran = await staff("Imran Shaikh", "TECHNICIAN", "9822000333", 400);
  const sagar = await staff("Sagar Pawar", "TECHNICIAN", "9822000444", 250);
  const vikas = await staff("Vikas More", "TECHNICIAN", "9822000555", 120);
  await staff("Neha Joshi", "RECEPTIONIST", "9822000666", 200);

  const cust = (fullName: string, phone: string, city = "Pune", address = "") =>
    db.customer.create({ data: { ...o, fullName, phone, city, state: "Maharashtra", address, createdAt: ago(60) } });
  const amit = await cust("Amit Sharma", "9822012345", "Pune", "Flat 4, Kothrud");
  const priya = await cust("Priya Nair", "9890123456", "Pune", "Baner Road");
  const rohan = await cust("Rohan Gupta", "9765432109", "Pimpri-Chinchwad", "Akurdi");
  const sunita = await cust("Sunita Patil", "9923456780", "Pune", "Sadashiv Peth");
  const faisal = await cust("Faisal Khan", "9881122334", "Pune", "Camp area");
  const kavita = await cust("Kavita Rao", "9370011223", "Pune", "Aundh");

  const asset = (customerId: string, kind: string, brand: string, model: string, serialNumber = "") =>
    db.asset.create({ data: { ...o, customerId, kind, brand, model, serialNumber } });
  const iphone = await asset(amit.id, "PHONE", "Apple", "iPhone 12", "F2LXK123");
  const hpLaptop = await asset(priya.id, "LAPTOP", "HP", "Pavilion 15");
  const samsung = await asset(rohan.id, "PHONE", "Samsung", "Galaxy M31");
  const oppo = await asset(sunita.id, "PHONE", "Oppo", "A57");
  const ro = await asset(faisal.id, "RO_PURIFIER", "Kent", "Grand Plus");
  const ac = await asset(kavita.id, "AC", "Voltas", "1.5T Split");
  const site = await db.site.create({ data: { ...o, customerId: kavita.id, label: "Home", address: "Aundh, Pune 411007", city: "Pune" } });
  const siteF = await db.site.create({ data: { ...o, customerId: faisal.id, label: "Shop", address: "Camp, Pune 411001", city: "Pune" } });

  type JobSeed = {
    ticket: string; template: string; workType: string; mode: string; customerId: string; assetId?: string; siteId?: string;
    techId?: string; title: string; issue: string; status: string; agreed: number; createdAt: Date;
    scheduledAt?: Date; expected?: Date; completedAt?: Date; warrantyUntil?: Date; priority?: string; parts?: string; diagnosis?: string; work?: string;
  };
  const makeJob = (j: JobSeed) =>
    db.workOrder.create({
      data: {
        ...o, ticketNumber: j.ticket, template: j.template, workType: j.workType, workMode: j.mode, customerId: j.customerId,
        assetId: j.assetId, siteId: j.siteId, technicianId: j.techId, title: j.title, reportedIssue: j.issue, status: j.status,
        agreedAmountPaise: j.agreed, createdAt: j.createdAt, scheduledAt: j.scheduledAt, expectedCompletionAt: j.expected,
        completedAt: j.completedAt, warrantyUntil: j.warrantyUntil, priority: j.priority ?? "NORMAL", partsUsed: j.parts ?? "",
        diagnosis: j.diagnosis ?? "", workPerformed: j.work ?? "",
      },
    });
  const ev = (workOrderId: string, type: string, description: string, at: Date, actor = "Neha Joshi", source = "WEB") =>
    db.workOrderEvent.create({ data: { ...o, workOrderId, type, description, actor, source, createdAt: at } });
  const pay = (workOrderId: string, customerId: string, technicianId: string | undefined, amount: number, method: string, at: Date, notes = "") =>
    db.payment.create({ data: { ...o, workOrderId, customerId, technicianId, amountPaise: rs(amount), method, paidAt: at, createdAt: at, notes } });
  const cost = (workOrderId: string, category: string, amount: number, description: string, technicianId?: string, paidInCash = false) =>
    db.jobCost.create({ data: { ...o, workOrderId, category, amountPaise: rs(amount), description, technicianId, paidInCash } });
  const evidence = (workOrderId: string, type: string, note: string, at: Date, createdBy: string) =>
    db.workOrderEvidence.create({ data: { ...o, workOrderId, type, note, createdBy, createdAt: at } });

  // 1. Completed screen repair, fully paid, with evidence and warranty running out soon.
  const j1 = await makeJob({ ticket: "SF-1001", template: "REPAIR", workType: "REPAIR", mode: "IN_SHOP", customerId: amit.id, assetId: iphone.id, techId: imran.id, title: "iPhone screen replacement", issue: "Cracked display, touch not working in the lower half.", status: "DELIVERED", agreed: rs(4500), createdAt: ago(22), expected: ago(21), completedAt: ago(20), warrantyUntil: ahead(10), parts: "OLED display assembly", diagnosis: "Display and digitizer damaged.", work: "Replaced display assembly, tested touch and Face ID." });
  await ev(j1.id, "JOB_CREATED", "Job SF-1001 created for Amit Sharma (Received).", ago(22), "Neha Joshi");
  await ev(j1.id, "COMPLAINT_RECORDED", "Customer complaint: Cracked display, touch not working in the lower half.", ago(22), "Neha Joshi");
  await ev(j1.id, "TECHNICIAN_ASSIGNED", "Assigned to Imran Shaikh.", ago(22), "Anita Deshmukh");
  await ev(j1.id, "QUOTATION", "Quotation of ₹4500 sent to Amit Sharma; awaiting approval.", ago(21, 5), "Imran Shaikh");
  await ev(j1.id, "CUSTOMER_APPROVAL", "Customer approved the quotation (recorded by staff).", ago(21, 3), "Anita Deshmukh");
  await ev(j1.id, "WORK_STARTED", "Work started.", ago(21), "Imran Shaikh");
  await evidence(j1.id, "BEFORE_PHOTO", "Cracked screen before repair (demo note, no file).", ago(21), "Imran Shaikh");
  await evidence(j1.id, "AFTER_PHOTO", "New display fitted (demo note, no file).", ago(20), "Imran Shaikh");
  await ev(j1.id, "EVIDENCE_ADDED", "Evidence added: before photo.", ago(21), "Imran Shaikh");
  await ev(j1.id, "EVIDENCE_ADDED", "Evidence added: after photo.", ago(20), "Imran Shaikh");
  await ev(j1.id, "JOB_COMPLETED", "Job completed.", ago(20), "Imran Shaikh");
  await ev(j1.id, "WARRANTY_CREATED", `Warranty valid until ${ahead(10).toDateString()}.`, ago(20), "System");
  await pay(j1.id, amit.id, imran.id, 2000, "CASH", ago(20, 2));
  await pay(j1.id, amit.id, imran.id, 2500, "UPI", ago(20, 2));
  await ev(j1.id, "PAYMENT_RECEIVED", "Payment of ₹2000 recorded via CASH (not bank-verified).", ago(20, 2), "Imran Shaikh");
  await ev(j1.id, "PAYMENT_RECEIVED", "Payment of ₹2500 recorded via UPI (not bank-verified).", ago(20, 2), "Imran Shaikh");
  await cost(j1.id, "PARTS", 2200, "OLED display assembly");
  await cost(j1.id, "LABOUR", 500, "Technician labour");

  // 2. Waiting for approval for several days -> pending approval alert.
  const j2 = await makeJob({ ticket: "SF-1002", template: "REPAIR", workType: "REPAIR", mode: "IN_SHOP", customerId: priya.id, assetId: hpLaptop.id, techId: sagar.id, title: "Laptop not booting", issue: "Laptop shows black screen after logo.", status: "WAITING_APPROVAL", agreed: rs(3500), createdAt: ago(6), expected: ahead(3), diagnosis: "Faulty SSD; replacement recommended." });
  await ev(j2.id, "JOB_CREATED", "Job SF-1002 created for Priya Nair (Received).", ago(6));
  await ev(j2.id, "COMPLAINT_RECORDED", "Customer complaint: Laptop shows black screen after logo.", ago(6));
  await ev(j2.id, "TECHNICIAN_ASSIGNED", "Assigned to Sagar Pawar.", ago(6), "Anita Deshmukh");
  await ev(j2.id, "STATUS_CHANGED", "Status changed from Received to Diagnosing.", ago(5), "Sagar Pawar");
  await ev(j2.id, "STATUS_CHANGED", "Status changed from Diagnosing to Waiting for Approval.", ago(4), "Sagar Pawar");
  const ap = await db.customerApproval.create({ data: { ...o, workOrderId: j2.id, kind: "QUOTATION", amountPaise: rs(3500), requestedAt: ago(4) } });
  await ev(j2.id, "QUOTATION", "Quotation of ₹3500 sent to Priya Nair; awaiting approval.", ago(4), "Sagar Pawar");
  void ap;

  // 3. Overdue job, part-paid.
  const j3 = await makeJob({ ticket: "SF-1003", template: "REPAIR", workType: "REPAIR", mode: "IN_SHOP", customerId: rohan.id, assetId: samsung.id, techId: sagar.id, title: "Samsung battery replacement", issue: "Battery drains in 2 hours and phone heats up.", status: "REPAIRING", agreed: rs(1800), createdAt: ago(7), expected: ago(2), priority: "HIGH" });
  await ev(j3.id, "JOB_CREATED", "Job SF-1003 created for Rohan Gupta (Received).", ago(7));
  await ev(j3.id, "COMPLAINT_RECORDED", "Customer complaint: Battery drains in 2 hours and phone heats up.", ago(7));
  await ev(j3.id, "TECHNICIAN_ASSIGNED", "Assigned to Sagar Pawar.", ago(7), "Anita Deshmukh");
  await ev(j3.id, "STATUS_CHANGED", "Status changed from Waiting for Parts to Repairing.", ago(3), "Sagar Pawar");
  await ev(j3.id, "WORK_STARTED", "Work started.", ago(3), "Sagar Pawar");
  await pay(j3.id, rohan.id, sagar.id, 500, "CASH", ago(7), "Advance");
  await ev(j3.id, "PAYMENT_RECEIVED", "Payment of ₹500 recorded via CASH (not bank-verified).", ago(7), "Sagar Pawar");
  await cost(j3.id, "PARTS", 900, "Battery (OEM)");

  // 4. Delivered, balance due, no evidence.
  const j4 = await makeJob({ ticket: "SF-1004", template: "REPAIR", workType: "REPAIR", mode: "IN_SHOP", customerId: sunita.id, assetId: oppo.id, techId: imran.id, title: "Water damage cleaning", issue: "Phone fell in water, not switching on.", status: "DELIVERED", agreed: rs(2500), createdAt: ago(4), expected: ago(1), completedAt: ago(1), warrantyUntil: ahead(29) });
  await ev(j4.id, "JOB_CREATED", "Job SF-1004 created for Sunita Patil (Received).", ago(4));
  await ev(j4.id, "COMPLAINT_RECORDED", "Customer complaint: Phone fell in water, not switching on.", ago(4));
  await ev(j4.id, "TECHNICIAN_ASSIGNED", "Assigned to Imran Shaikh.", ago(4), "Anita Deshmukh");
  await ev(j4.id, "JOB_COMPLETED", "Job completed.", ago(1), "Imran Shaikh");
  await pay(j4.id, sunita.id, imran.id, 1000, "CASH", ago(1));
  await ev(j4.id, "PAYMENT_RECEIVED", "Payment of ₹1000 recorded via CASH (not bank-verified).", ago(1), "Imran Shaikh");
  await cost(j4.id, "PARTS", 300, "Cleaning chemicals and small parts");
  await cost(j4.id, "LABOUR", 400, "Technician labour");

  // 5. RO service, low margin, cash not handed over for days.
  const j5 = await makeJob({ ticket: "SF-1005", template: "RO_SERVICE", workType: "RO_SERVICE", mode: "ON_SITE", customerId: faisal.id, assetId: ro.id, siteId: siteF.id, techId: vikas.id, title: "RO membrane and filter service", issue: "Water output slow and tastes salty.", status: "COMPLETED", agreed: rs(1200), createdAt: ago(6), expected: ago(5), completedAt: ago(4), warrantyUntil: ahead(26), parts: "Membrane, sediment filter" });
  await ev(j5.id, "JOB_CREATED", "Job SF-1005 created for Faisal Khan (New Request).", ago(6));
  await ev(j5.id, "TECHNICIAN_ASSIGNED", "Assigned to Vikas More.", ago(6), "Anita Deshmukh");
  await ev(j5.id, "JOB_COMPLETED", "Job completed.", ago(4), "Vikas More");
  await evidence(j5.id, "WORK_NOTE", "Replaced membrane and sediment filter; TDS dropped from 640 to 90.", ago(4), "Vikas More");
  await ev(j5.id, "EVIDENCE_ADDED", "Evidence added: work note.", ago(4), "Vikas More");
  await pay(j5.id, faisal.id, vikas.id, 1200, "CASH", ago(4));
  await ev(j5.id, "PAYMENT_RECEIVED", "Payment of ₹1200 recorded via CASH (not bank-verified).", ago(4), "Vikas More");
  await cost(j5.id, "PARTS", 950, "Membrane and sediment filter");
  await cost(j5.id, "TRAVEL", 150, "Fuel", vikas.id, false);

  // 6. AC job in progress today.
  const j6 = await makeJob({ ticket: "SF-1006", template: "AC_SERVICE", workType: "AC_SERVICE", mode: "ON_SITE", customerId: kavita.id, assetId: ac.id, siteId: site.id, techId: imran.id, title: "AC not cooling", issue: "Split AC running but no cooling.", status: "IN_PROGRESS", agreed: rs(2200), createdAt: ago(1), scheduledAt: now, expected: ahead(1) });
  await ev(j6.id, "JOB_CREATED", "Job SF-1006 created for Kavita Rao (New Request).", ago(1));
  await ev(j6.id, "COMPLAINT_RECORDED", "Customer complaint: Split AC running but no cooling.", ago(1));
  await ev(j6.id, "TECHNICIAN_ASSIGNED", "Assigned to Imran Shaikh.", ago(1), "Anita Deshmukh");
  await ev(j6.id, "STATUS_CHANGED", "Status changed from Inspection to Work in Progress.", ago(0, 2), "Imran Shaikh");
  await ev(j6.id, "WORK_STARTED", "Work started.", ago(0, 2), "Imran Shaikh");
  await db.scheduledVisit.create({ data: { ...o, workOrderId: j6.id, technicianId: imran.id, scheduledAt: now, status: "SCHEDULED" } });
  await db.serviceContract.create({ data: { ...o, customerId: kavita.id, assetId: ac.id, kind: "AMC", startsAt: ago(300), endsAt: ahead(65), nextServiceDue: ahead(5), amountPaise: rs(3000), notes: "Quarterly AMC" } });

  // 7. Repeat complaint for the same iPhone.
  const j7 = await makeJob({ ticket: "SF-1007", template: "REPAIR", workType: "REPAIR", mode: "IN_SHOP", customerId: amit.id, assetId: iphone.id, title: "iPhone screen replacement", issue: "Touch flickering again after repair.", status: "RECEIVED", agreed: rs(0), createdAt: ago(0, 1), expected: ahead(2) });
  await ev(j7.id, "JOB_CREATED", "Job SF-1007 created for Amit Sharma (Received).", ago(0, 1));
  await ev(j7.id, "COMPLAINT_RECORDED", "Customer complaint: Touch flickering again after repair.", ago(0, 1));

  // 8. Installation enquiry.
  const j8 = await makeJob({ ticket: "SF-1008", template: "INSTALLATION", workType: "INSTALLATION", mode: "INSTALLATION", customerId: faisal.id, siteId: siteF.id, techId: manager.id, title: "4-camera CCTV installation", issue: "Install 4 cameras with DVR at shop.", status: "SITE_SURVEY", agreed: rs(25000), createdAt: ago(2), scheduledAt: ahead(3), expected: ahead(10) });
  await ev(j8.id, "JOB_CREATED", "Job SF-1008 created for Faisal Khan (Enquiry).", ago(2));
  await ev(j8.id, "STATUS_CHANGED", "Status changed from Enquiry to Site Survey.", ago(1), "Anita Deshmukh");
  await ev(j8.id, "FOLLOW_UP_SCHEDULED", `Scheduled for ${ahead(3).toDateString()}.`, ago(1), "Anita Deshmukh");

  // Cash settlement: Imran handed over part of his cash.
  await db.cashSettlement.create({ data: { ...o, technicianId: imran.id, amountPaise: rs(2000), receivedById: owner.id, settledAt: ago(19), notes: "Handed over at shop" } });

  await db.auditLog.create({ data: { ...o, action: opts.reset ? "DEMO_RESET_COMPLETED" : "DEMO_SEEDED", entityType: "Organization", entityId: organizationId, actor: "System", detail: "Demo records created" } });
  return { seeded: true, organizationId };
}
