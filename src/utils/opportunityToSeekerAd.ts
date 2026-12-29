import type { Opportunity, OpportunityAttachment } from "@/types/Opportunity/opportunity";
import type {
  SeekerAd,
  SeekerAdCategory,
} from "@/types/Seeker/seeker";
import { optionalText, textList } from "@/utils/optionalText";

type OpportunityInput = {
  [K in keyof Opportunity]?: Opportunity[K] | null;
};

type AdSource = Omit<OpportunityInput, "files" | "skills"> & {
  skills?: (string | null | undefined)[] | null;
  files?: (Partial<OpportunityAttachment> | null | undefined)[] | null;
};

function mapCategory(categoryId: string | undefined): SeekerAdCategory {
  if (!categoryId) return "other";
  if (["graphic", "craft"].includes(categoryId)) return "design";
  if (["video", "audio"].includes(categoryId)) return "video";
  if (["code", "data"].includes(categoryId)) return "programming";
  return "other";
}

export function opportunityToSeekerAd(
  opportunity: AdSource | null | undefined,
  options?: { forRequestStore?: boolean },
): SeekerAd | undefined {
  const id = optionalText(opportunity?.id);
  if (!opportunity || !id) return undefined;

  const kind =
    opportunity.type === "internship" ? "internship" : "work";

  const { budget, durationDays, deadlineInDays } = opportunity;
  const amountToman = typeof budget === "number" && Number.isFinite(budget)
    ? Math.round(budget * 1000)
    : undefined;
  const employerName = optionalText(opportunity.employerName);

  return {
    id: options?.forRequestStore ? `backend:${id}` : id,
    sourceOpportunityId: id,
    detailPath: `/seeker/ads/${encodeURIComponent(id)}`,
    title: optionalText(opportunity.title) ?? "جزئیات آگهی",
    kind,
    category: mapCategory(optionalText(opportunity.categoryId)),
    employerName,
    employerAvatarUrl: optionalText(opportunity.employerAvatarUrl),
    employerInitial:
      (optionalText(opportunity.employerInitial) ?? employerName)?.charAt(0) || "؟",
    employerCollabsCount: opportunity.employerCollabsCount ?? undefined,
    budget: kind === "work" ? amountToman : undefined,
    stipend: kind === "internship" ? amountToman : undefined,
    matchPercent: opportunity.matchPercent ?? undefined,
    minAge: opportunity.minAge ?? undefined,
    maxAge: opportunity.maxAge ?? undefined,
    deadline: optionalText(opportunity.applyDeadline) ?? "",
    publishedAt:
      optionalText(opportunity.publishedAt) ??
      optionalText(opportunity.createdAt) ??
      "",
    saved: Boolean(opportunity.saved),
    description: optionalText(opportunity.description),
    skills: textList(opportunity.skills),
    deliverables: optionalText(opportunity.deliverables),
    deliveryFormat: optionalText(opportunity.deliveryFormat),
    files: Array.isArray(opportunity.files)
      ? opportunity.files.flatMap((file) =>
          file && typeof file === "object" ? [{
            name: optionalText(file.name) ?? "فایل پیوست",
            meta: optionalText(file.meta) ?? "",
            url: optionalText(file.url),
          }] : [],
        )
      : undefined,
    collabDuration: typeof durationDays === "number" && Number.isFinite(durationDays)
      ? `${durationDays} روز`
      : undefined,
    applicantsCount: opportunity.applicantsCount ?? undefined,
    application:
      opportunity.acceptingApplications === false ||
      (typeof deadlineInDays === "number" && deadlineInDays < 0)
        ? "expired"
        : "open",
  };
}
