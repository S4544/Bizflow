import type { WorkflowTemplate } from "../repair";

const s = (id: string, label: string) => ({ id, label });

export const acServiceTemplate: WorkflowTemplate = {
  id: "AC_SERVICE",
  label: "AC Repair & Maintenance",
  description: "On-site AC inspection, repair and maintenance.",
  workType: "AC_SERVICE",
  defaultWorkMode: "ON_SITE",
  defaultAssetKind: "AC",
  statuses: [
    s("NEW_REQUEST", "New Request"),
    s("SCHEDULED", "Scheduled"),
    s("ASSIGNED", "Assigned"),
    s("ON_THE_WAY", "On the Way"),
    s("INSPECTION", "Inspection"),
    s("IN_PROGRESS", "Work in Progress"),
    s("COMPLETED", "Completed"),
    s("FOLLOW_UP", "Follow-up"),
  ],
  warrantyDays: 30,
  completionStatus: "COMPLETED",
  closedStatuses: ["COMPLETED", "FOLLOW_UP"],
  workStartedStatus: "IN_PROGRESS",
};
