import { postingToForm } from "./postingForm";
import { type CreateAdForm } from "@/types/Employer/createAd";
import { draftInput, type DraftInput, type DraftReview } from "./workDraftApi";
import type { DraftHint } from "./draftRegistry";
import { selectedSkillLevels } from "@/utils/employerAdFields";
export function reviewToForm(r: DraftReview, levels?: DraftHint["skillLevels"]): CreateAdForm {
  const form = postingToForm(r);
  return { ...form, skillLevels: selectedSkillLevels(form.skills, levels ?? {}) };
}
// Preserve documented server-side fields not editable in the existing form.
export function editDraftInput(form: CreateAdForm, original: DraftReview, initial: CreateAdForm): DraftInput {
  const input = draftInput(form, initial);
  const old = original.details;
  if (input.details.opportunity_type !== old.opportunity_type) throw new Error("نوع آگهی قابل تغییر نیست.");
  if (old.skill_level !== undefined) input.details.skill_level = old.skill_level;
  if (input.details.opportunity_type === "work" && old.opportunity_type === "work") {
    if (form.deliverables === initial.deliverables) input.details.deliverables = [...(old.deliverables ?? [])];
    if (form.deliveryFormat === initial.deliveryFormat) input.details.delivery_formats = [...(old.delivery_formats ?? [])];
    if (old.duration_days !== undefined && form.deadline === initial.deadline && form.startDate === initial.startDate && form.deliveryDate === initial.deliveryDate) input.details.duration_days = old.duration_days;
  }
  return input;
}
export function sameAttachmentMetadata(a: DraftReview["attachments"], b: DraftReview["attachments"]) {
  return a.length === b.length && a.every((x,i) => x.name === b[i].name && x.size === b[i].size && x.content_type === b[i].content_type);
}
export function attachmentUrl(value: string): string {
  const u = new URL(value);
  if (!["http:", "https:"].includes(u.protocol) || u.username || u.password) throw new Error("آدرس دانلود معتبر نیست.");
  return u.href;
}
