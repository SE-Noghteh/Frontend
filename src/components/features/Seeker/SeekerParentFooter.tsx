import { useQuery } from "@tanstack/react-query";
import { Check } from "lucide-react";

import { apiClient } from "@/lib/apiClient";
import { registrationReviewService } from "@/services/Auth/JobSeeker/registrationReviewService";

interface SeekerParentFooterProps {
  userId: string;
}

interface ParentIdentity {
  parent_connected?: boolean;
  admin_approved_parent?: boolean;
  parent_relationship?: string;
  // Optional: the Swagger identity schema does not guarantee these fields.
  parent_first_name?: string;
  parent_last_name?: string;
}

const relationshipLabels: Record<string, string> = {
  father: "پدر",
  mother: "مادر",
  guardian: "سرپرست",
  "پدر": "پدر",
  "مادر": "مادر",
  "سرپرست": "سرپرست",
};

function parentName(data?: Pick<ParentIdentity, "parent_first_name" | "parent_last_name">): string {
  return [data?.parent_first_name, data?.parent_last_name]
    .filter((part): part is string => typeof part === "string" && Boolean(part.trim()))
    .map((part) => part.trim())
    .join(" ");
}

/** Read only the signed-in seeker's own parent information; never use demo identity data. */
export function SeekerParentFooter({ userId }: SeekerParentFooterProps) {
  const identity = useQuery({
    queryKey: ["seeker-sidebar-parent", userId, "identity"],
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: ParentIdentity }>("/job-seekers/me");
      return data.data;
    },
    staleTime: 30_000,
  });

  const directName = parentName(identity.data);
  const connected = identity.data?.parent_connected === true;
  const signupName = useQuery({
    queryKey: ["seeker-sidebar-parent", userId, "name"],
    queryFn: async () => {
      const response = await registrationReviewService.getSignupReview();
      return parentName(response.data);
    },
    enabled: connected && !directName,
    staleTime: 30_000,
  });

  // Do not show a fictitious parent for accounts without a connected parent.
  if (!identity.isLoading && !identity.isError && !connected) return null;

  const approved = connected && identity.data?.admin_approved_parent === true;
  const relation = relationshipLabels[identity.data?.parent_relationship?.trim().toLowerCase() ?? ""];
  const name = directName || signupName.data || "";
  const subtitle = identity.isError && !identity.data
    ? "دریافت اطلاعات والد ناموفق بود."
    : identity.isLoading || (!name && signupName.isLoading)
      ? "در حال دریافت اطلاعات والد..."
      : [name || "نام والد از سرور دریافت نشد", relation].filter(Boolean).join(" · ");

  return (
    <div className="relative overflow-hidden rounded-2xl bg-brand-peach-soft p-3 text-start">
      <span aria-hidden="true" className="absolute -top-4 -start-4 size-14 rounded-full bg-accent-default/35" />
      <p className="relative flex items-center gap-1.5 text-label font-bold text-text-primary">
        {approved && <Check size={14} aria-hidden="true" className="text-success" />}
        {approved ? "والد تأییدکننده قرارداد" : connected ? "والد متصل" : "اطلاعات والد"}
      </p>
      <p role="status" className="relative mt-1 text-caption text-text-secondary">
        {subtitle}
      </p>
    </div>
  );
}
