import { db } from "../db/client";
import { AppError } from "@/lib/errors";
import { normalizePhone } from "@/domain/validations/phone";
import { outstandingBalance, totalCollected, totalReceivable } from "@/domain/calculations/money";
import { customerSchema } from "../validation/schemas";
import { customerRepository } from "../repositories/customer.repository";
import { appendAudit } from "../repositories/events.repository";
import { assertPermission } from "../auth/permissions";
import type { RequestContext } from "../context";

export const customerService = {
  async list(ctx: RequestContext, opts: { q?: string; city?: string } = {}) {
    const rows = await customerRepository.list(ctx.organizationId, opts);
    return rows.map((c) => ({
      ...c,
      jobCount: c.workOrders.length,
      outstandingPaise: totalReceivable(c.workOrders),
    }));
  },

  async listPaginated(
    ctx: RequestContext,
    opts: { q?: string; city?: string; page?: number; pageSize?: number } = {},
  ) {
    const page = Math.max(1, opts.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, opts.pageSize ?? 20));
    const skip = (page - 1) * pageSize;
    const [total, rows] = await Promise.all([
      customerRepository.count(ctx.organizationId, { q: opts.q, city: opts.city }),
      customerRepository.list(ctx.organizationId, {
        q: opts.q,
        city: opts.city,
        skip,
        take: pageSize,
      }),
    ]);
    return {
      total,
      page,
      pageSize,
      pageCount: Math.max(1, Math.ceil(total / pageSize)),
      rows: rows.map((c) => ({
        ...c,
        jobCount: c.workOrders.length,
        outstandingPaise: totalReceivable(c.workOrders),
      })),
    };
  },

  async getProfile(ctx: RequestContext, id: string) {
    const c = await customerRepository.get(ctx.organizationId, id);
    if (!c) return null;
    const jobs = c.workOrders.map((w) => ({
      ...w,
      collectedPaise: totalCollected(w.payments),
      outstandingPaise: outstandingBalance(w.agreedAmountPaise, w.payments),
    }));
    return { ...c, jobs, outstandingPaise: totalReceivable(c.workOrders) };
  },

  /** Creates a customer, rejecting duplicates by normalized phone within the organization. */
  async create(ctx: RequestContext, raw: unknown) {
    assertPermission(ctx, "customer:write");
    const input = customerSchema.parse(raw);
    const phone = normalizePhone(input.phone);
    return db.$transaction(async (tx) => {
      const dup = await customerRepository.findByPhone(tx, ctx.organizationId, phone);
      if (dup) throw new AppError(`A customer with this phone already exists: ${dup.fullName}.`, "CONFLICT");
      const created = await tx.customer.create({
        data: { ...input, phone, altPhone: input.altPhone ? normalizePhone(input.altPhone) : "", organizationId: ctx.organizationId },
      });
      await appendAudit(tx, { organizationId: ctx.organizationId, action: "CUSTOMER_CREATED", entityType: "Customer", entityId: created.id, actor: ctx.actor, detail: created.fullName });
      return created;
    });
  },

  async update(ctx: RequestContext, id: string, raw: unknown) {
    assertPermission(ctx, "customer:write");
    const input = customerSchema.parse(raw);
    const phone = normalizePhone(input.phone);
    return db.$transaction(async (tx) => {
      const existing = await customerRepository.findInOrg(tx, ctx.organizationId, id);
      if (!existing) throw new AppError("Customer not found.", "NOT_FOUND");
      const dup = await customerRepository.findByPhone(tx, ctx.organizationId, phone);
      if (dup && dup.id !== id) throw new AppError(`Another customer already uses this phone: ${dup.fullName}.`, "CONFLICT");
      const updated = await tx.customer.update({
        where: { id },
        data: { ...input, phone, altPhone: input.altPhone ? normalizePhone(input.altPhone) : "" },
      });
      await appendAudit(tx, { organizationId: ctx.organizationId, action: "CUSTOMER_UPDATED", entityType: "Customer", entityId: id, actor: ctx.actor, detail: updated.fullName });
      return updated;
    });
  },
};
