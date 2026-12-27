import type { CreateAdForm } from "@/types/Employer/createAd";

type PostingFormDraft = {
  fields: Omit<CreateAdForm, "attachments">;
  hasAttachments: boolean;
};

const draftKey = (id: string) => "noghteh.posting-form." + id;

export function readPostingFormDraft(id: string): PostingFormDraft | undefined {
  try {
    const raw = sessionStorage.getItem(draftKey(id));
    if (raw) return JSON.parse(raw) as PostingFormDraft;
  } catch {
    // The form can still start from its server values.
  }
}

export function savePostingFormDraft(id: string, form: CreateAdForm) {
  const { attachments, ...fields } = form;
  const draft: PostingFormDraft = {
    fields: { ...fields, acceptedTerms: false },
    hasAttachments: attachments.length > 0,
  };
  sessionStorage.setItem(draftKey(id), JSON.stringify(draft));
}

export function removePostingFormDraft(id: string) {
  try {
    sessionStorage.removeItem(draftKey(id));
  } catch {
    // A storage error must not undo a successful publication.
  }
}
