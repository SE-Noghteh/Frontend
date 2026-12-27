import { decodePlan, encodePlan, generalOutput, hasDeliveryPlan } from "@/components/features/Agreement/deliveryPlan";

import { useState } from "react";
import { selectedSkillLevels, normalizeWeeklyHours } from "@/utils/employerAdFields";

import {
  INITIAL_CREATE_AD_FORM,
} from "@/types/Employer/createAd";

import type {
  CreateAdForm,
  CreateAdErrors,
  CreateAdStep,
} from "@/types/Employer/createAd";

import { firstInvalidAdStep, validateEmployerAdDates, validateEmployerAdStep, type AdStepErrors } from "@/utils/validateEmployerAd";

export function useCreateEmployerAd(
  initialForm: CreateAdForm = INITIAL_CREATE_AD_FORM,
  isEdit = false,
) {
  const [step, setStep] = useState<CreateAdStep>(1);

  const [originalForm] = useState<CreateAdForm>(
    () => ({
      ...initialForm,
      skills: [...initialForm.skills],
      skillLevels: selectedSkillLevels(initialForm.skills, initialForm.skillLevels),
      attachments: [...initialForm.attachments],
      weeklyHours: normalizeWeeklyHours(initialForm.weeklyHours),
    }),
  );

  const [form, setForm] = useState<CreateAdForm>(
    () => ({
      ...initialForm,
      skills: [...initialForm.skills],
      skillLevels: selectedSkillLevels(initialForm.skills, initialForm.skillLevels),
      attachments: [...initialForm.attachments],
      weeklyHours: normalizeWeeklyHours(initialForm.weeklyHours),
    }),
  );

  const [errors, setErrors] =
    useState<CreateAdErrors>({});
  const [serverErrors, setServerErrors] = useState<AdStepErrors>({});

  // Update form fields

  function updateField<K extends keyof CreateAdForm>(
    key: K,
    value: CreateAdForm[K],
  ) {
    const nextForm = {
      ...form,
      [key]: value,
    };

    if (key === "skills") {
      nextForm.skillLevels = selectedSkillLevels(nextForm.skills, nextForm.skillLevels);
    }
    if (key === "kind" && nextForm.kind === "internship") {
      nextForm.attachments = [];
    }
    if (nextForm.kind === "internship" && key === "hasAllowance" && !nextForm.hasAllowance && hasDeliveryPlan(nextForm.deliverables)) nextForm.deliverables=encodePlan(decodePlan(nextForm.deliverables).map(s=>({...s,percent:0})),generalOutput(nextForm.deliverables));
    if (key === "deliverables" && !hasDeliveryPlan(nextForm.deliverables)) {
      nextForm.internshipReleaseMode = "end";
    }
    if (key !== "acceptedTerms") nextForm.acceptedTerms = false;
    setForm(nextForm);

    setServerErrors((previous) => {
      if (key === "kind") return {};
      if (!previous[step]) return previous;
      const stepErrors = { ...previous[step] };
      delete stepErrors[key];
      if (key === "hasAllowance" && !nextForm.hasAllowance) {
        delete stepErrors.budget;
        delete stepErrors.internshipPaymentMode;
      }
      return { ...previous, [step]: stepErrors };
    });

    setErrors((previous) => {
      const nextErrors = {
        ...previous,
        [key]: undefined,
      };

      // Revalidate all relevant dates when any of them changes

      if (
        key === "deadline" ||
        key === "startDate" ||
        key === "deliveryDate"
      ) {
        const dateErrors = validateEmployerAdDates(nextForm, isEdit ? originalForm : undefined);

        nextErrors.deadline = nextForm.deadline
          ? dateErrors.deadline
          : undefined;

        nextErrors.startDate = nextForm.kind === "work" && nextForm.startDate
          ? dateErrors.startDate
          : undefined;

        nextErrors.deliveryDate = nextForm.deliveryDate
          ? dateErrors.deliveryDate
          : undefined;
      }

      return nextErrors;
    });
  }

  // Validate the current step

  function validateStep(): boolean {
    const nextErrors = validateEmployerAdStep(form, step, isEdit ? originalForm : undefined);
    setErrors(nextErrors);
    return !Object.values({ ...nextErrors, ...serverErrors[step] }).some(Boolean);
  }

  function showStepErrors(target: CreateAdStep, fieldErrors: CreateAdErrors) {
    setStep(target);
    setErrors(fieldErrors);
  }

  function validateAllSteps() {
    const invalid = firstInvalidAdStep(form, isEdit ? originalForm : undefined, serverErrors);
    if (!invalid) return true;
    showStepErrors(invalid.step, invalid.errors);
    return false;
  }

  function applyServerErrors(fieldErrors: AdStepErrors) {
    if (!Object.keys(fieldErrors).length) return false;
    const invalid = firstInvalidAdStep(form, isEdit ? originalForm : undefined, fieldErrors);
    if (!invalid) return false;
    setServerErrors(fieldErrors);
    showStepErrors(invalid.step, {});
    return true;
  }

  // Navigate to the next step

  function nextStep() {
    if (!validateStep()) return;

    const maxStep = isEdit ? 5 : 6;

    setStep((previous) =>
      Math.min(previous + 1, maxStep) as CreateAdStep,
    );
  }

  // Navigate to the previous step

  function previousStep() {
    setErrors({});

    setStep((previous) =>
      Math.max(previous - 1, 1) as CreateAdStep,
    );
  }

  // Navigate to a completed step

  function goToStep(target: CreateAdStep) {
    if (target >= step) return;

    setErrors({});
    setStep(target);
  }

  // Async attachment restoration must not overwrite text edited while downloading.
  function restoreAttachments(files: File[]) {
    setForm(previous => ({ ...previous, attachments: files }));
    setErrors(previous => ({ ...previous, attachments: undefined }));
  }

  return {
    step,
    form,
    restoreAttachments,
    errors: { ...errors, ...serverErrors[step] },
    updateField,
    validateStep,
    validateAllSteps,
    applyServerErrors,
    nextStep,
    previousStep,
    goToStep,
  };
}
