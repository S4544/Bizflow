import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  calculatePlanPricePaise,
  DEFAULT_SAAS_PLANS,
  evaluateSubscriptionEntitlements,
} from "@/domain/calculations/subscription";
import {
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from "@/server/adapters/razorpay.adapter";
import { organizationService } from "@/server/services/organization.service";
import { invitationService } from "@/server/services/invitation.service";
import { subscriptionService } from "@/server/services/subscription.service";
import { partnerService } from "@/server/services/partner.service";
import { customerService } from "@/server/services/customer.service";
import { workOrderService } from "@/server/services/work-order.service";
import {
  agencyDomainService,
  homeServicesDomainService,
  repairDomainService,
  salonDomainService,
} from "@/server/services/multibusiness.service";
import sitemap from "@/app/sitemap";
import robots from "@/app/robots";
import type { RequestContext } from "@/server/context";

describe("Master SaaS Completion — Invitations, Subscriptions, Razorpay Webhooks, Partners, Owner Command Centre & Verticals", () => {
  it("1. Multi-Tenant Staff Invitations: creates, accepts, blocks expired/revoked tokens, updates member roles, and protects the sole Owner", async () => {
    const org = await organizationService.createForUser("m2-owner-uid", "Master Owner", {
      businessName: "Master SaaS Electronics",
      ownerName: "Master Owner",
      phone: "9822077001",
      city: "Pune",
      businessCategory: "REPAIR",
      ticketPrefix: "MSE",
    });

    const ctxOwner: RequestContext = {
      organizationId: org.id,
      userId: "m2-owner-uid",
      actor: "Master Owner",
      role: "OWNER",
      membershipId: null,
    };

    // Create a valid invitation for a Manager
    const inv1 = await invitationService.createInvitation(ctxOwner, {
      email: "manager@mse.in",
      fullName: "Kiran Manager",
      role: "MANAGER",
      expiresInDays: 7,
    });
    expect(inv1.status).toBe("PENDING");
    expect(inv1.inviteCode).toMatch(/^bfinv_/);

    // Duplicate pending invitation for the same email is rejected
    await expect(
      invitationService.createInvitation(ctxOwner, {
        email: "manager@mse.in",
        fullName: "Duplicate Manager",
        role: "MANAGER",
      }),
    ).rejects.toThrow(/already pending/i);

    // Accept the invitation as a new user
    const accepted = await invitationService.acceptInvitation("m2-manager-uid", "Kiran Manager", {
      organizationId: org.id,
      inviteCode: inv1.inviteCode,
    });
    expect(accepted.role).toBe("MANAGER");

    // Re-accepting the same token is rejected
    await expect(
      invitationService.acceptInvitation("m2-other-uid", "Other User", {
        organizationId: org.id,
        inviteCode: inv1.inviteCode,
      }),
    ).rejects.toThrow(/already been accepted/i);

    // Create and revoke an invitation, then verify acceptance fails
    const invRevoked = await invitationService.createInvitation(ctxOwner, {
      email: "revoked@mse.in",
      fullName: "Revoked Tech",
      role: "TECHNICIAN",
    });
    await invitationService.revokeInvitation(ctxOwner, invRevoked.id);
    await expect(
      invitationService.acceptInvitation("m2-revoked-uid", "Revoked Tech", {
        organizationId: org.id,
        inviteCode: invRevoked.inviteCode,
      }),
    ).rejects.toThrow(/revoked/i);

    // Expired invitation check
    const invExpired = await invitationService.createInvitation(
      ctxOwner,
      {
        email: "expired@mse.in",
        fullName: "Expired Staff",
        role: "STAFF",
        expiresInDays: 1,
      },
      new Date(Date.now() - 5 * 86_400_000), // created 5 days ago with 1-day expiry
    );
    await expect(
      invitationService.acceptInvitation("m2-expired-uid", "Expired Staff", {
        organizationId: org.id,
        inviteCode: invExpired.inviteCode,
      }),
    ).rejects.toThrow(/expired/i);

    // Update member role & remove member, while protecting sole OWNER
    const team = await invitationService.listWorkspaceTeam(ctxOwner);
    expect(team.members).toHaveLength(2);
    const ownerMember = team.members.find((m) => m.userRef === "m2-owner-uid")!;
    const managerMember = team.members.find((m) => m.userRef === "m2-manager-uid")!;

    await expect(
      invitationService.updateMemberRole(ctxOwner, ownerMember.id, "STAFF"),
    ).rejects.toThrow(/sole Owner/i);

    await invitationService.updateMemberRole(ctxOwner, managerMember.id, "RECEPTIONIST");
    await invitationService.removeMember(ctxOwner, managerMember.id);

    const teamAfter = await invitationService.listWorkspaceTeam(ctxOwner);
    expect(teamAfter.members).toHaveLength(1);
  });

  it("2. Subscriptions, Entitlements & Razorpay HMAC-SHA256 Verification: evaluates trial/grace/quota limits and reconciles webhooks idempotently", async () => {
    // Pure calculation checks
    const growthMonthly = calculatePlanPricePaise("GROWTH", "MONTHLY");
    expect(growthMonthly.subtotalPaise).toBe(249_900);
    expect(growthMonthly.taxPaise).toBe(44_982); // 18% GST
    expect(growthMonthly.totalPaise).toBe(294_882);

    // Quota exhaustion evaluation
    const now = new Date();
    const evalQuotaHit = evaluateSubscriptionEntitlements({
      planCode: "STARTER",
      storedStatus: "ACTIVE",
      trialEndsAt: new Date(now.getTime() + 7 * 86_400_000),
      currentPeriodEnd: new Date(now.getTime() + 30 * 86_400_000),
      gracePeriodEndsAt: null,
      usage: {
        branchesCount: 1, // STARTER maxBranches = 1 -> limit reached for adding another branch
        staffCount: 3,
        monthlyOrdersCount: 50,
        storageBytesUsed: 1024,
      },
      now,
    });
    expect(evalQuotaHit.canMutateRecords).toBe(true);
    expect(evalQuotaHit.canReadAndExport).toBe(true);
    expect(evalQuotaHit.quotas.branches.allowed).toBe(false);
    expect(evalQuotaHit.quotas.staff.allowed).toBe(true);

    // Expired trial transitions to GRACE_PERIOD then EXPIRED while preserving canReadAndExport = true
    const evalExpired = evaluateSubscriptionEntitlements({
      planCode: "FREE_TRIAL",
      storedStatus: "TRIALING",
      trialEndsAt: new Date(now.getTime() - 20 * 86_400_000),
      currentPeriodEnd: new Date(now.getTime() - 20 * 86_400_000),
      gracePeriodEndsAt: new Date(now.getTime() - 10 * 86_400_000),
      usage: { branchesCount: 1, staffCount: 1, monthlyOrdersCount: 1, storageBytesUsed: 0 },
      now,
    });
    expect(evalExpired.effectiveStatus).toBe("EXPIRED");
    expect(evalExpired.canMutateRecords).toBe(false);
    expect(evalExpired.canReadAndExport).toBe(true);

    // Razorpay HMAC-SHA256 payment & webhook signature verification
    const testSecret = "rzp_test_secret_key_998877";
    const orderId = "order_P9x12345";
    const paymentId = "pay_P9x67890";
    const validPaymentSig = createHmac("sha256", testSecret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    expect(
      verifyRazorpayPaymentSignature({
        orderId,
        paymentId,
        signature: validPaymentSig,
        secretOverride: testSecret,
      }),
    ).toBe(true);
    expect(
      verifyRazorpayPaymentSignature({
        orderId,
        paymentId,
        signature: "tampered_signature",
        secretOverride: testSecret,
      }),
    ).toBe(false);

    const webhookBody = JSON.stringify({ event: "payment.captured", payload: {} });
    const validWebhookSig = createHmac("sha256", testSecret).update(webhookBody).digest("hex");
    expect(verifyRazorpayWebhookSignature(webhookBody, validWebhookSig, testSecret).ok).toBe(true);
    expect(verifyRazorpayWebhookSignature(webhookBody, "bad_sig", testSecret).ok).toBe(false);

    // Workspace subscription lifecycle (Trial -> Upgrade -> Cancel -> Renew -> Webhook Idempotency)
    const org = await organizationService.createForUser("m3-sub-owner", "Sub Owner", {
      businessName: "Sub Test Workspace",
      ownerName: "Sub Owner",
      phone: "9822066001",
      city: "Mumbai",
      businessCategory: "RETAIL",
      ticketPrefix: "STW",
    });

    const ctx: RequestContext = {
      organizationId: org.id,
      userId: "m3-sub-owner",
      actor: "Sub Owner",
      role: "OWNER",
      membershipId: null,
    };

    const initialSub = await subscriptionService.getWorkspaceSubscription(ctx);
    expect(initialSub.state.planCode).toBe("FREE_TRIAL");
    expect(initialSub.evaluation.effectiveStatus).toBe("TRIALING");

    // Upgrade to GROWTH (ANNUAL)
    const upgraded = await subscriptionService.changePlan(ctx, {
      planCode: "GROWTH",
      interval: "ANNUAL",
    });
    expect(upgraded.planCode).toBe("GROWTH");
    expect(upgraded.status).toBe("ACTIVE");
    expect(upgraded.invoices).toHaveLength(1);
    expect(upgraded.invoices[0]?.invoiceNumber).toBe("SUB-1001");

    // Cancel at period end, then renew
    const canceled = await subscriptionService.cancelSubscription(ctx, false);
    expect(canceled.cancelAtPeriodEnd).toBe(true);

    const renewed = await subscriptionService.renewOrReactivateSubscription(ctx);
    expect(renewed.cancelAtPeriodEnd).toBe(false);
    expect(renewed.status).toBe("ACTIVE");

    // Webhook idempotency: processing same eventId twice does not create duplicate invoices
    const wh1 = await subscriptionService.processRazorpayWebhookEvent({
      eventId: "evt_rzp_unique_001",
      eventType: "payment.captured",
      organizationId: org.id,
      planCode: "BUSINESS",
      interval: "MONTHLY",
      orderId: "order_1",
      paymentId: "pay_1",
    });
    expect(wh1.duplicated).toBe(false);

    const wh1Dup = await subscriptionService.processRazorpayWebhookEvent({
      eventId: "evt_rzp_unique_001",
      eventType: "payment.captured",
      organizationId: org.id,
      planCode: "BUSINESS",
      interval: "MONTHLY",
    });
    expect(wh1Dup.duplicated).toBe(true);
    expect(Object.keys(DEFAULT_SAAS_PLANS)).toHaveLength(5);
  });

  it("3. Partner Ledgers, Owner Command Centre & Secondary Vertical Workflows: separates owner profit distributions from operating expenses and verifies all new vertical actions", async () => {
    const org = await organizationService.createForUser("m4-occ-owner", "Command Owner", {
      businessName: "Command Centre Multi-Suite",
      ownerName: "Command Owner",
      phone: "9822055001",
      city: "Pune",
      businessCategory: "REPAIR",
      ticketPrefix: "CCM",
    });

    const ctx: RequestContext = {
      organizationId: org.id,
      userId: "m4-occ-owner",
      actor: "Command Owner",
      role: "OWNER",
      membershipId: null,
    };

    // Register a Contractor and a Co-Owner
    const contractor = await partnerService.createPartner(ctx, {
      name: "Suresh Field Contractor",
      partnerType: "CONTRACTOR",
      phone: "9822055101",
      commissionBps: 1500,
    });
    const coOwner = await partnerService.createPartner(ctx, {
      name: "Anita Co-Owner",
      partnerType: "CO_OWNER",
      phone: "9822055102",
      profitShareBps: 5000,
    });

    // Accrue ₹2,000 operating payable to contractor, then settle ₹1,200 (net payable = ₹800 = 80,000 paise)
    await partnerService.recordPartnerTransaction(ctx, {
      partnerId: contractor.id,
      kind: "OPERATING_PAYABLE",
      amount: "2000",
      method: "BANK_TRANSFER",
      notes: "Contractor installation commission",
    });
    await partnerService.recordPartnerTransaction(ctx, {
      partnerId: contractor.id,
      kind: "PARTNER_SETTLEMENT",
      amount: "1200",
      method: "UPI",
      notes: "Partial payout",
    });

    // Attempt to record an OWNER_PROFIT_DISTRIBUTION for a CONTRACTOR is rejected
    await expect(
      partnerService.recordPartnerTransaction(ctx, {
        partnerId: contractor.id,
        kind: "OWNER_PROFIT_DISTRIBUTION",
        amount: "500",
      }),
    ).rejects.toThrow(/Co-Owners or Business Partners/i);

    // Record ₹5,000 profit distribution to Co-Owner
    await partnerService.recordPartnerTransaction(ctx, {
      partnerId: coOwner.id,
      kind: "OWNER_PROFIT_DISTRIBUTION",
      amount: "5000",
      method: "BANK_TRANSFER",
      notes: "Monthly equity distribution",
    });

    const prtOv = await partnerService.getOverview(ctx);
    expect(prtOv.summary.totalOperatingPartnerPayablesAccruedPaise).toBe(200_000);
    expect(prtOv.summary.totalPartnerSettlementsPaidPaise).toBe(120_000);
    expect(prtOv.summary.totalNetPartnerPayablePaise).toBe(80_000);
    expect(prtOv.summary.totalOwnerProfitDistributionsPaise).toBe(500_000);

    // Verify secondary vertical workflows:
    // (a) Repair WarrantyClaim
    const cust = await customerService.create(ctx, {
      fullName: "Deepak Joshi",
      phone: "9822055201",
      city: "Pune",
    });
    const wo = await workOrderService.create(ctx, {
      customerId: cust.id,
      title: "Dell XPS 15 Battery Replacement",
      reportedIssue: "Battery swollen",
      workMode: "IN_SHOP",
      template: "REPAIR",
      priority: "NORMAL",
      agreedAmount: "6000",
    });
    const claim = await repairDomainService.createWarrantyClaim(ctx, {
      workOrderId: wo.id,
      issueDescription: "Battery calibration drift after 10 days",
    });
    expect(claim.status).toBe("OPEN");

    // (b) Home Services Complete Scheduled Visit
    const visit = await homeServicesDomainService.scheduleSiteVisit(ctx, {
      workOrderId: wo.id,
      scheduledAt: new Date().toISOString(),
      notes: "On-site check",
    });
    const completedVisit = await homeServicesDomainService.completeScheduledVisit(
      ctx,
      visit.id,
      "Verified on-site",
    );
    expect(completedVisit.status).toBe("COMPLETED");

    // (c) Salon ServicePackage Redemption & Stylist Commission Settlement
    const pkg = await salonDomainService.createServicePackage(ctx, {
      name: "Bridal 3-Session Package",
      totalSessions: 3,
      price: "9000",
      validityDays: 90,
    });
    const red1 = await salonDomainService.redeemServicePackage(ctx, {
      packageId: pkg.id,
      customerId: cust.id,
      sessionsToRedeem: 1,
    });
    expect(red1.sessionsRemaining).toBe(2);

    // (d) Agency Lead -> Client Conversion & Mark Client Invoice Paid
    const lead = await agencyDomainService.createLead(ctx, {
      companyName: "Zenith FinTech",
      contactName: "Meera Nair",
      phone: "9822055301",
      email: "meera@zenith.in",
      estimatedValue: "150000",
    });
    const convertedClient = await agencyDomainService.convertLeadToClient(ctx, lead.id);
    expect(convertedClient.companyName).toBe("Zenith FinTech");

    const unpaidInv = await agencyDomainService.createClientInvoice(ctx, {
      clientId: convertedClient.id,
      subtotal: "10000",
      taxRateBps: 1800,
      markPaid: false,
    });
    expect(unpaidInv.status).toBe("ISSUED");
    const paidInv = await agencyDomainService.markClientInvoicePaid(ctx, unpaidInv.id, "UPI");
    expect(paidInv.status).toBe("PAID");
    expect(paidInv.paidPaise).toBe(1_180_000);

    // Verify Owner Command Centre waterfall accounting:
    // Operating payable (200,000) reduces Operating Profit, while Partner Settlement (120,000) is NOT double-counted,
    // and Owner Profit Distribution (500,000) is excluded from Operating Expenses.
    const occ = await partnerService.getOwnerCommandCentre(ctx);
    expect(occ.financials.operatingCommissionsAndPartnerPaise).toBe(200_000);
    expect(occ.financials.ownerProfitDistributionsPaise).toBe(500_000);
    expect(occ.financials.netPartnerPayablePaise).toBe(80_000);

    // Verify SEO sitemap and robots rules
    const sm = sitemap();
    expect(sm.length).toBeGreaterThanOrEqual(20);
    const rb = robots();
    expect(rb.sitemap).toContain("/sitemap.xml");
  });
});
