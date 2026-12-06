import type { WorkflowTemplate } from "../repair";

const s = (id: string, label: string) => ({ id, label });

export const installationTemplate: WorkflowTemplate = {
  id: "INSTALLATION",
  label: "Installation (CCTV / Solar)",
  description: "Site survey, quotation, installation and handover.",
  workType: "INSTALLATION",
  defaultWorkMode: "INSTALLATION",
  defaultAssetKind: "CCTV",
  statuses: [
    s("ENQUIRY", "Enquiry"),
    s("SITE_SURVEY", "Site Survey"),
    s("QUOTATION", "Quotation"),
    s("APPROVED", "Approved"),
    s("SCHEDULED", "Scheduled"),
    s("INSTALLATION", "Installation"),
    s("TESTING", "Testing"),
    s("HANDOVER", "Handover"),
  ],
  warrantyDays: 365,
  completionStatus: "HANDOVER",
  closedStatuses: ["HANDOVER"],
  workStartedStatus: "INSTALLATION",
  approvalStatus: "QUOTATION",
};
