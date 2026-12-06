import type { Prisma, PrismaClient } from "@prisma/client";
import type { EventType } from "@/domain/models/constants";

export type Tx = Prisma.TransactionClient | PrismaClient;

/** Append a Job Passport event. Events are never updated or deleted; corrections add a new event. */
export function appendEvent(
  tx: Tx,
  p: {
    organizationId: string;
    workOrderId: string;
    type: EventType;
    description: string;
    actor: string;
    source?: string;
    relatedType?: string;
    relatedId?: string;
    correctsEventId?: string;
  },
) {
  return tx.workOrderEvent.create({
    data: { source: "WEB", ...p },
  });
}

/** Append a generic audit log entry (for actions not tied to one work order). */
export function appendAudit(
  tx: Tx,
  p: { organizationId: string; action: string; entityType: string; entityId?: string; actor: string; detail?: string },
) {
  return tx.auditLog.create({ data: { detail: "", ...p } });
}
