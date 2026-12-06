import type { TemplateId } from "@/domain/models/constants";
import { repairTemplate, type WorkflowTemplate } from "./repair";
import { roServiceTemplate } from "./ro-service";
import { acServiceTemplate } from "./ac-service";
import { installationTemplate } from "./installation";

export type { WorkflowTemplate, StatusDef } from "./repair";

export const TEMPLATES: Record<TemplateId, WorkflowTemplate> = {
  REPAIR: repairTemplate,
  RO_SERVICE: roServiceTemplate,
  AC_SERVICE: acServiceTemplate,
  INSTALLATION: installationTemplate,
};

export function getTemplate(id: string): WorkflowTemplate {
  return TEMPLATES[id as TemplateId] ?? repairTemplate;
}

/** Label for a status id; falls back to the raw id so historic records never break after template changes. */
export function statusLabel(templateId: string, statusId: string): string {
  const t = TEMPLATES[templateId as TemplateId];
  return t?.statuses.find((x) => x.id === statusId)?.label ?? statusId.replace(/_/g, " ");
}

export function isStatusValid(templateId: string, statusId: string): boolean {
  return getTemplate(templateId).statuses.some((x) => x.id === statusId);
}
