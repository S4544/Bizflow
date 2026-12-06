import type { TemplateId, WorkMode } from "@/domain/models/constants";

export interface StatusDef {
  id: string;
  label: string;
}

export interface WorkflowTemplate {
  id: TemplateId;
  label: string;
  description: string;
  workType: string;
  defaultWorkMode: WorkMode;
  defaultAssetKind: string;
  statuses: StatusDef[];
  /** Warranty granted on completion, in days (0 = none). */
  warrantyDays: number;
  /** Status that marks the job as completed (sets completedAt). */
  completionStatus: string;
  /** Statuses after which a job is no longer "active" (no overdue/approval alerts). */
  closedStatuses: string[];
  /** Status that indicates work has started (records WORK_STARTED). */
  workStartedStatus: string;
  /** Status that means the job is waiting for customer approval, if any. */
  approvalStatus?: string;
}

const s = (id: string, label: string): StatusDef => ({ id, label });

export const repairTemplate: WorkflowTemplate = {
  id: "REPAIR",
  label: "Mobile & Laptop Repair",
  description: "In-shop device repair with approval and pickup.",
  workType: "REPAIR",
  defaultWorkMode: "IN_SHOP",
  defaultAssetKind: "PHONE",
  statuses: [
    s("RECEIVED", "Received"),
    s("DIAGNOSING", "Diagnosing"),
    s("WAITING_APPROVAL", "Waiting for Approval"),
    s("WAITING_PARTS", "Waiting for Parts"),
    s("REPAIRING", "Repairing"),
    s("READY_FOR_PICKUP", "Ready for Pickup"),
    s("DELIVERED", "Delivered"),
    s("CANCELLED", "Cancelled"),
  ],
  warrantyDays: 30,
  completionStatus: "DELIVERED",
  closedStatuses: ["DELIVERED", "CANCELLED"],
  workStartedStatus: "REPAIRING",
  approvalStatus: "WAITING_APPROVAL",
};
