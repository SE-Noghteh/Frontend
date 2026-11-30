import axios from "axios";

import { parentHttpClient } from "@/services/Auth/Parent/parentHttpClient";
import type {
  OtpResponse,
  ParentInvitationInfo,
  ParentLoginResponse,
  ParentSignupCorrectionPayload,
  ParentSignupForm,
  ParentSignupPayload,
  ParentSignupResponse,
  ParentSignupReviewStatusResponse,
  PasswordResetResponse,
  PasswordResetTokenResponse,
} from "@/types/Auth/parentAuth";

const PARENT_SIGNUP_TRACKING_CODE_KEY = "parent.signup.tracking-code";

interface StoredParentSignupTrackingCode {
  trackingCode: string;
  phone: string;
}

function readStoredParentSignupTrackingCode(): StoredParentSignupTrackingCode | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(PARENT_SIGNUP_TRACKING_CODE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredParentSignupTrackingCode>;
    if (typeof parsed.trackingCode !== "string" || !parsed.trackingCode) {
      return null;
    }
    return {
      trackingCode: parsed.trackingCode,
      phone: typeof parsed.phone === "string" ? parsed.phone : "",
    };
  } catch {
    return null;
  }
}

export function getStoredParentSignupTrackingCode(): string | null {
  return readStoredParentSignupTrackingCode()?.trackingCode ?? null;
}

function storeParentSignupTrackingCode(
  trackingCode?: string,
  phone?: string,
): void {
  if (typeof window === "undefined" || !trackingCode) return;
  try {
    const stored: StoredParentSignupTrackingCode = {
      trackingCode,
      phone: phone ?? "",
    };
    window.sessionStorage.setItem(
      PARENT_SIGNUP_TRACKING_CODE_KEY,
      JSON.stringify(stored),
    );
  } catch {
    // Signup must remain successful even if browser storage is unavailable.
  }
}

function clearMismatchedParentSignupTrackingCode(phone: string): void {
  if (typeof window === "undefined") return;
  const stored = readStoredParentSignupTrackingCode();
  if (stored?.phone && stored.phone !== phone) {
    try {
      window.sessionStorage.removeItem(PARENT_SIGNUP_TRACKING_CODE_KEY);
    } catch {
      // Ignore storage failures; authentication itself must not fail.
    }
  }
}

/**
 * Backend failures are displayed by the parentHttpClient response interceptor.
 * Returning an empty string for Axios errors prevents the same message from
 * being duplicated inside forms and dialogs. Local validation stays inline.
 */
export function getParentAuthErrorMessage(
  error: unknown,
  fallback = "خطایی رخ داد. دوباره تلاش کن.",
): string {
  return axios.isAxiosError(error) ? "" : fallback;
}

export async function loginParent(
  phone: string,
  password: string,
): Promise<ParentLoginResponse> {
  const response = await parentHttpClient.post<ParentLoginResponse>(
    "/parents/login",
    { phone, password },
  );

  clearMismatchedParentSignupTrackingCode(response.data.data.phone);
  return response.data;
}

export async function getParentProfile() {
  const response = await parentHttpClient.get<ParentLoginResponse["data"]>(
    "/parents/me",
  );

  clearMismatchedParentSignupTrackingCode(response.data.phone);
  return response.data;
}

/** Returns the saved parent signup form, review status and temporary file URLs. */
export async function getParentSignupForm(): Promise<ParentSignupForm> {
  const response = await parentHttpClient.get<ParentSignupForm>(
    "/parents/signup",
  );

  return response.data;
}

/**
 * Tracking-code status remains available after the fifth correction deletes
 * the parent account. The code is kept in sessionStorage for this browser tab.
 */
export async function getParentSignupStatus(): Promise<ParentSignupReviewStatusResponse> {
  const trackingCode = getStoredParentSignupTrackingCode();
  const response = await parentHttpClient.get<ParentSignupReviewStatusResponse>(
    "/parents/signup/status",
    trackingCode
      ? { headers: { "X-Signup-Tracking-Code": trackingCode } }
      : undefined,
  );

  return response.data;
}

export async function logoutParent(): Promise<void> {
  await parentHttpClient.post("/parents/logout");
}

export async function validateParentInvitation(
  code: string,
): Promise<ParentInvitationInfo> {
  const response = await parentHttpClient.post<ParentInvitationInfo>(
    "/parents/invitations/validate",
    { code },
  );

  return response.data;
}

export async function submitParentSignup(
  payload: ParentSignupPayload,
): Promise<OtpResponse> {
  const form = new FormData();

  form.append("code", payload.code);
  form.append("relationship", payload.relationship);
  form.append("password", payload.password);
  form.append(
    "consent_accepted",
    payload.consentAccepted ? "true" : "false",
  );
  form.append("identity_document", payload.identityDocument);
  form.append("consent_video", payload.consentVideo);

  const response = await parentHttpClient.post<OtpResponse>(
    "/parents/signup",
    form,
  );

  return response.data;
}

/**
 * PUT /parents/signup accepts multipart/form-data while the account is in
 * needs_correction. Only changed values and replacement files are sent;
 * omitted fields/files are intentionally retained by the backend.
 */
export async function submitParentSignupCorrection(
  payload: ParentSignupCorrectionPayload,
): Promise<ParentSignupReviewStatusResponse> {
  if (
    !Number.isInteger(payload.correctionAttempts) ||
    payload.correctionAttempts < 0 ||
    payload.correctionAttempts > 4
  ) {
    throw new Error("تعداد اصلاحات پرونده معتبر نیست. صفحه را تازه‌سازی کن.");
  }

  const hasChanges = Boolean(
    payload.firstName !== undefined ||
      payload.lastName !== undefined ||
      payload.relationship !== undefined ||
      payload.password !== undefined ||
      payload.consentAccepted === true ||
      payload.identityDocument ||
      payload.consentVideo,
  );

  if (!hasChanges) {
    throw new Error("حداقل یک مورد را اصلاح کن.");
  }

  if (payload.password !== undefined) {
    const passwordBytes = new TextEncoder().encode(payload.password).length;
    if (passwordBytes < 8 || passwordBytes > 72) {
      throw new Error("رمز عبور باید بین ۸ تا ۷۲ بایت باشد.");
    }
  }

  const form = new FormData();
  form.append("correction_attempts", String(payload.correctionAttempts));

  if (payload.firstName !== undefined) {
    form.append("first_name", payload.firstName);
  }
  if (payload.lastName !== undefined) {
    form.append("last_name", payload.lastName);
  }
  if (payload.relationship !== undefined) {
    form.append("relationship", payload.relationship);
  }
  if (payload.password !== undefined) {
    form.append("password", payload.password);
  }
  if (payload.consentAccepted === true) {
    form.append("consent_accepted", "true");
  }
  if (payload.identityDocument) {
    form.append("identity_document", payload.identityDocument);
  }
  if (payload.consentVideo) {
    form.append("consent_video", payload.consentVideo);
  }

  const response = await parentHttpClient.put<ParentSignupReviewStatusResponse>(
    "/parents/signup",
    form,
  );

  return response.data;
}

export async function resendParentSignupOtp(
  code: string,
): Promise<OtpResponse> {
  const response = await parentHttpClient.post<OtpResponse>(
    "/parents/otp",
    { code },
  );

  return response.data;
}

export async function verifyParentSignupOtp(
  phone: string,
  otp: string,
): Promise<ParentSignupResponse> {
  const response = await parentHttpClient.post<ParentSignupResponse>(
    "/parents/verify-otp",
    { phone, otp },
  );

  storeParentSignupTrackingCode(response.data.tracking_code, response.data.phone);
  return response.data;
}

export async function requestParentPasswordReset(
  phone: string,
): Promise<OtpResponse> {
  const response = await parentHttpClient.post<OtpResponse>(
    "/parents/forgot-password",
    { phone },
  );

  return response.data;
}

export async function verifyParentPasswordResetOtp(
  phone: string,
  otp: string,
): Promise<PasswordResetTokenResponse> {
  const response =
    await parentHttpClient.post<PasswordResetTokenResponse>(
      "/parents/verify-reset-otp",
      { phone, otp },
    );

  return response.data;
}

export async function setParentNewPassword(
  resetToken: string,
  newPassword: string,
): Promise<PasswordResetResponse> {
  const response = await parentHttpClient.post<PasswordResetResponse>(
    "/parents/reset-password",
    {
      reset_token: resetToken,
      new_password: newPassword,
    },
  );

  return response.data;
}
