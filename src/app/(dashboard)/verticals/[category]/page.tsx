import Link from "next/link";
import { notFound } from "next/navigation";
import { getContext } from "@/server/context";
import {
  agencyDomainService,
  coachingDomainService,
  homeServicesDomainService,
  repairDomainService,
  retailDomainService,
  salonDomainService,
} from "@/server/services/multibusiness.service";
import { formatDate } from "@/lib/format";
import { PageHeader } from "@/components/ui/card";
import {
  AgencyVerticalClient,
  CoachingVerticalClient,
  HomeServicesVerticalClient,
  RepairVerticalClient,
  RetailVerticalClient,
  SalonVerticalClient,
} from "@/features/verticals/vertical-workspace-client";

const VERTICAL_SLUGS = [
  "repair",
  "home-services",
  "salon",
  "coaching",
  "retail",
  "agency",
] as const;

type VerticalSlug = (typeof VERTICAL_SLUGS)[number];

export default async function VerticalWorkspacePage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  if (!VERTICAL_SLUGS.includes(category as VerticalSlug)) {
    notFound();
  }

  const ctx = await getContext();
  const slug = category as VerticalSlug;

  const navTabs = [
    { slug: "repair", label: "1. Mobile & Laptop Repair" },
    { slug: "home-services", label: "2. RO, AC & Home Services" },
    { slug: "salon", label: "3. Salons & Beauty Studios" },
    { slug: "coaching", label: "4. Coaching & Training" },
    { slug: "retail", label: "5. Retail & Wholesale" },
    { slug: "agency", label: "6. Agencies & Studios" },
  ];

  return (
    <div className="space-y-5">
      {/* 6-Vertical Suite Switcher Strip */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[#E6E4DD] bg-white p-2">
        {navTabs.map((t) => {
          const active = t.slug === slug;
          return (
            <Link
              key={t.slug}
              href={`/verticals/${t.slug}`}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                active
                  ? "bg-[#1B4332] text-white"
                  : "text-[#3D3C38] hover:bg-[#FAF8F5] hover:text-[#141413]"
              }`}
            >
              {t.label}
            </Link>
          );
        })}
      </div>

      {slug === "repair" && await renderRepair(ctx)}
      {slug === "home-services" && await renderHomeServices(ctx)}
      {slug === "salon" && await renderSalon(ctx)}
      {slug === "coaching" && await renderCoaching(ctx)}
      {slug === "retail" && await renderRetail(ctx)}
      {slug === "agency" && await renderAgency(ctx)}
    </div>
  );
}

async function renderRepair(ctx: Awaited<ReturnType<typeof getContext>>) {
  const ov = await repairDomainService.getOverview(ctx);
  return (
    <>
      <PageHeader
        title="Mobile, Laptop & Electronics Repair Suite"
        subtitle="Bench diagnostics, dual-IMEI/serial tracking, spare-parts inventory consumption, and 30-day warranty management."
      />
      <RepairVerticalClient
        data={{
          kpis: ov.kpis,
          jobs: ov.jobs.map((j) => ({
            id: j.id,
            ticketNumber: j.ticketNumber,
            title: j.title,
            status: j.status,
            customerName: j.customer.fullName,
            agreedAmountPaise: j.agreedAmountPaise,
          })),
          spareParts: ov.spareParts,
          diagnostics: ov.diagnostics.map((d) => ({
            id: d.id,
            workOrderTicket: d.workOrder.ticketNumber,
            findings: d.findings,
            recommendedAction: d.recommendedAction,
            estimatedPartsPaise: d.estimatedPartsPaise,
            estimatedLaborPaise: d.estimatedLaborPaise,
          })),
          warranties: ov.warranties.map((w) => ({
            id: w.id,
            workOrderId: w.workOrderId,
            ticketNumber: w.workOrder.ticketNumber,
            customerName: w.customer.fullName,
            status: w.status,
            endsAt: formatDate(w.endsAt),
            claimsCount: w.claims.length,
            latestClaim: w.claims[w.claims.length - 1]?.issueReported ?? null,
          })),
        }}
      />
    </>
  );
}

async function renderHomeServices(ctx: Awaited<ReturnType<typeof getContext>>) {
  const ov = await homeServicesDomainService.getOverview(ctx);
  return (
    <>
      <PageHeader
        title="RO, AC & Home Services Operations Suite"
        subtitle="Field technician dispatch, site visit scheduling, on-site TDS/pressure verification checklists, and AMC preventive schedules."
      />
      <HomeServicesVerticalClient
        data={{
          kpis: ov.kpis,
          jobs: ov.jobs.map((j) => ({
            id: j.id,
            ticketNumber: j.ticketNumber,
            title: j.title,
            customerName: j.customer.fullName,
          })),
          customers: ov.customers.map((c) => ({ id: c.id, fullName: c.fullName, phone: c.phone })),
          staff: ov.staff.map((s) => ({ id: s.id, name: s.name, role: s.role })),
          visits: ov.visits.map((v) => ({
            id: v.id,
            ticketNumber: v.workOrder.ticketNumber,
            customerName: v.workOrder.customer.fullName,
            technicianName: v.technician?.name ?? "Unassigned",
            scheduledAt: formatDate(v.scheduledAt),
            status: v.status,
          })),
          contracts: ov.contracts.map((c) => ({
            id: c.id,
            customerName: c.customer.fullName,
            kind: c.kind,
            amountPaise: c.amountPaise,
            nextServiceDue: formatDate(c.nextServiceDue),
            visitsCount: c.schedules.length,
          })),
        }}
      />
    </>
  );
}

async function renderSalon(ctx: Awaited<ReturnType<typeof getContext>>) {
  const ov = await salonDomainService.getOverview(ctx);
  return (
    <>
      <PageHeader
        title="Salons, Spas & Beauty Studios Suite"
        subtitle="Treatment catalogue, stylist appointment & walk-in queue, multi-session packages, POS checkout, and automated integer-paise stylist commissions."
      />
      <SalonVerticalClient
        data={{
          kpis: ov.kpis,
          services: ov.services,
          appointments: ov.appointments.map((a) => ({
            id: a.id,
            bookingNumber: a.bookingNumber,
            customerName: a.customer.fullName,
            stylistName: a.primaryStylist?.name ?? "Any Stylist",
            status: a.status,
            isWalkIn: a.isWalkIn,
            totalPaise: a.totalPaise,
            paidPaise: a.paidPaise,
            serviceNames: a.services.map((s) => s.salonService.name).join(", "),
          })),
          commissions: ov.commissions.map((c) => ({
            id: c.id,
            stylistName: c.stylist.name,
            bookingNumber: c.appointment.bookingNumber,
            serviceAmountPaise: c.serviceAmountPaise,
            commissionPaise: c.commissionPaise,
            status: c.status,
          })),
          packages: ov.packages.map((p) => ({
            id: p.id,
            name: p.name,
            totalSessions: p.totalSessions,
            pricePaise: p.pricePaise,
            validityDays: p.validityDays,
            redemptions: p.redemptions.map((r) => ({
              id: r.id,
              customerName: r.customer.fullName,
              sessionsUsed: r.sessionsUsed,
              sessionsTotal: r.sessionsTotal,
              status: r.status,
            })),
          })),
          customers: ov.customers.map((c) => ({ id: c.id, fullName: c.fullName, phone: c.phone })),
          staff: ov.staff.map((s) => ({ id: s.id, name: s.name })),
        }}
      />
    </>
  );
}

async function renderCoaching(ctx: Awaited<ReturnType<typeof getContext>>) {
  const ov = await coachingDomainService.getOverview(ctx);
  return (
    <>
      <PageHeader
        title="Coaching & Training Institutes Suite"
        subtitle="Student admissions, course & batch management, lecture attendance sheets, integer-paise fee installment ledgers, exam grading, and certificates."
      />
      <CoachingVerticalClient
        data={{
          kpis: ov.kpis,
          courses: ov.courses.map((c) => ({
            id: c.id,
            code: c.code,
            name: c.name,
            defaultFeePaise: c.defaultFeePaise,
          })),
          batches: ov.batches.map((b) => ({
            id: b.id,
            code: b.code,
            name: b.name,
            courseName: b.course.name,
            scheduleSummary: b.scheduleSummary,
          })),
          students: ov.students.map((s) => {
            const firstEnr = s.enrollments[0];
            const firstFee = s.feeAccounts[0];
            return {
              id: s.id,
              rollNumber: s.rollNumber,
              fullName: s.fullName,
              phone: s.phone,
              batchId: firstEnr?.batchId ?? "",
              batchCode: firstEnr?.batch.code ?? "—",
              paidPaise: firstFee?.paidPaise ?? 0,
              balancePaise: firstFee?.balancePaise ?? 0,
              hasCertificate: s.certificates.length > 0,
            };
          }),
          installments: ov.installments.map((i) => ({
            id: i.id,
            studentName: i.feeAccount.student.fullName,
            rollNumber: i.feeAccount.student.rollNumber,
            installmentNo: i.installmentNo,
            amountPaise: i.amountPaise,
            paidPaise: i.paidPaise,
            status: i.status,
          })),
        }}
      />
    </>
  );
}

async function renderRetail(ctx: Awaited<ReturnType<typeof getContext>>) {
  const ov = await retailDomainService.getOverview(ctx);
  return (
    <>
      <PageHeader
        title="Retail & Wholesale Shops Suite"
        subtitle="SKU & barcode catalogue, double-entry inventory movement ledger, supplier purchase orders & GRNs, POS/wholesale billing, and sales returns."
      />
      <RetailVerticalClient
        data={{
          kpis: ov.kpis,
          products: ov.products.map((p) => ({
            id: p.id,
            sku: p.sku,
            barcode: p.barcode,
            name: p.name,
            costPricePaise: p.costPricePaise,
            retailPricePaise: p.retailPricePaise,
            wholesalePricePaise: p.wholesalePricePaise,
            qtyOnHand: p.inventory[0]?.qtyOnHand ?? 0,
            reorderLevel: p.inventory[0]?.reorderLevel ?? 5,
          })),
          suppliers: ov.suppliers.map((s) => ({ id: s.id, name: s.name, phone: s.phone })),
          sales: ov.sales.map((s) => ({
            id: s.id,
            invoiceNumber: s.invoiceNumber,
            saleType: s.saleType,
            totalPaise: s.totalPaise,
            taxPaise: s.taxPaise,
            status: s.status,
            firstProductId: s.items[0]?.productId ?? "",
          })),
          movements: ov.movements.map((m) => ({
            id: m.id,
            productName: m.product.name,
            movementType: m.movementType,
            qtyDelta: m.qtyDelta,
            balanceAfter: m.balanceAfter,
            notes: m.notes,
          })),
        }}
      />
    </>
  );
}

async function renderAgency(ctx: Awaited<ReturnType<typeof getContext>>) {
  const ov = await agencyDomainService.getOverview(ctx);
  return (
    <>
      <PageHeader
        title="Agencies, Studios & Consulting Suite"
        subtitle="B2B lead pipeline, client CRM, milestone projects, billable timesheet tracking, deliverable sign-offs, retainers, and real-time project profitability."
      />
      <AgencyVerticalClient
        data={{
          kpis: ov.kpis,
          leads: ov.leads,
          clients: ov.clients.map((c) => ({
            id: c.id,
            companyName: c.companyName,
            primaryContactName: c.primaryContactName,
          })),
          projects: ov.projects.map((p) => ({
            id: p.id,
            code: p.code,
            name: p.name,
            clientName: p.client.companyName,
            billingModel: p.billingModel,
            budgetPaise: p.budgetPaise,
            invoicedPaise: p.invoicedPaise,
            netProfitPaise: p.profitability.netProfitPaise,
            budgetBurnPct: p.profitability.budgetBurnPct,
          })),
          deliverables: ov.deliverables.map((d) => ({
            id: d.id,
            title: d.title,
            projectCode: d.project.code,
            status: d.status,
          })),
          invoices: ov.invoices.map((i) => ({
            id: i.id,
            invoiceNumber: i.invoiceNumber,
            clientName: i.client.companyName,
            projectCode: i.project?.code ?? "—",
            totalPaise: i.totalPaise,
            paidPaise: i.paidPaise,
            status: i.status,
          })),
          staff: ov.staff.map((s) => ({ id: s.id, name: s.name })),
        }}
      />
    </>
  );
}
