import { db } from "../db/client";
import type { Prisma } from "@prisma/client";
import type { Tx } from "./events.repository";

export const customerRepository = {
  buildWhere(organizationId: string, opts: { q?: string; city?: string } = {}): Prisma.CustomerWhereInput {
    const where: Prisma.CustomerWhereInput = { organizationId };
    if (opts.city) where.city = opts.city;
    if (opts.q) {
      const q = opts.q.trim();
      const digits = q.replace(/\D/g, "");
      where.OR = [
        { fullName: { contains: q } },
        { email: { contains: q } },
        { city: { contains: q } },
        ...(digits.length >= 3 ? [{ phone: { contains: digits } }] : []),
      ];
    }
    return where;
  },
  list(organizationId: string, opts: { q?: string; city?: string; skip?: number; take?: number } = {}) {
    const where = customerRepository.buildWhere(organizationId, opts);
    return db.customer.findMany({
      where,
      orderBy: { createdAt: "desc" },
      ...(typeof opts.skip === "number" ? { skip: opts.skip } : {}),
      ...(typeof opts.take === "number" ? { take: opts.take } : {}),
      include: { workOrders: { select: { id: true, status: true, agreedAmountPaise: true, payments: { select: { amountPaise: true, kind: true, method: true, status: true } } } } },
    });
  },
  count(organizationId: string, opts: { q?: string; city?: string } = {}) {
    const where = customerRepository.buildWhere(organizationId, opts);
    return db.customer.count({ where });
  },
  get(organizationId: string, id: string) {
    return db.customer.findFirst({
      where: { id, organizationId },
      include: {
        assets: true,
        workOrders: { orderBy: { createdAt: "desc" }, include: { payments: true, technician: true } },
        payments: { orderBy: { paidAt: "desc" }, include: { workOrder: { select: { ticketNumber: true } } } },
      },
    });
  },
  findByPhone(tx: Tx, organizationId: string, phone: string) {
    return tx.customer.findUnique({ where: { organizationId_phone: { organizationId, phone } } });
  },
  findInOrg(tx: Tx, organizationId: string, id: string) {
    return tx.customer.findFirst({ where: { id, organizationId } });
  },
  distinctCities(organizationId: string) {
    return db.customer.findMany({ where: { organizationId, city: { not: "" } }, select: { city: true }, distinct: ["city"] });
  },
};
