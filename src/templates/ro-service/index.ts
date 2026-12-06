import type { WorkflowTemplate } from "../repair";

const s = (id: string, label: string) => ({ id, label });

export const roServiceTemplate: WorkflowTemplate = {
  id: "RO_SERVICE",
  label: "RO Water Purifier Service",
  description: "On-site RO servicing with scheduled visits and follow-ups.",
  workType: "RO_SERVICE",
  defaultWorkMode: "ON_SITE",
  defaultAssetKind: "RO_PURIFIER",
  statuses: [
    s("NEW_REQUEST", "New Request"),
    s("SCHEDULED", "Scheduled"),
    s("ASSIGNED", "Assigned"),
    s("ON_THE_WAY", "On the Way"),
    s("ARRIVED", "Arrived"),
    s("IN_PROGRESS", "Work in Progress"),
    s("COMPLETED", "Completed"),
    s("FOLLOW_UP", "Follow-up"),
  ],
  warrantyDays: 30,
  completionStatus: "COMPLETED",
  closedStatuses: ["COMPLETED", "FOLLOW_UP"],
  workStartedStatus: "IN_PROGRESS",
};
