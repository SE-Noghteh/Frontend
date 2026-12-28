import type {
  ParentInvitationInfo,
  ParentRelationship,
} from "@/types/Auth/parentAuth";

type ParentSignupErrors = {
  relationship?: string;
  password?: string;
  confirmPassword?: string;
  identity?: string;
  video?: string;
  consent?: string;
  global?: string;
};

export interface ParentSignupDraft {
  step: 1 | 2 | 3 | 4;
  code: string;
  invitation: ParentInvitationInfo | null;
  relationship: ParentRelationship | "";
  identityDocument: File | null;
  consentVideo: File | null;
  password: string;
  confirmPassword: string;
  consentAccepted: boolean;
  errors: ParentSignupErrors;
  inviteError: string | null;
}

let parentSignupDraft: ParentSignupDraft | null = null;

/**
 * Keeps the draft in memory while navigating to the terms page.
 * File objects stay available without serializing sensitive data to storage.
 */
export function saveParentSignupDraft(
  draft: ParentSignupDraft,
): void {
  parentSignupDraft = draft;
}

export function getParentSignupDraft():
  | ParentSignupDraft
  | null {
  return parentSignupDraft;
}

export function clearParentSignupDraft(): void {
  parentSignupDraft = null;
}
