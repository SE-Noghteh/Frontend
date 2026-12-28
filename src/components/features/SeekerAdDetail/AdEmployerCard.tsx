import { InitialAvatar } from "@/components/ui/InitialAvatar";
import { useState } from "react";
import { PublicProfileDialog, type Summary } from "@/components/features/Profile/PublicProfileDialog";
import { BadgeCheck, Star, User, ChevronLeft } from "lucide-react";

import { SectionCard } from "@/components/ui/SectionCard";
import { optionalText } from "@/utils/optionalText";
import { toPersianDigits } from "@/utils/toPersianDigits";

interface AdEmployerCardProps {
  name?: string | null;
  initial?: string;
  collabsCount?: number;
  rating?: number;
  verified?: boolean;
  publicProfile?: Omit<Summary, "name" | "verified" | "collaborations">;
}

export function AdEmployerCard({
  name,
  initial,
  collabsCount,
  rating,
  verified = false,
  publicProfile,
}: AdEmployerCardProps) {
  const [open, setOpen] = useState(false);
  const employerName = optionalText(name);
  const hasPublicProfile = Boolean(employerName || publicProfile);
  const showVerification = Boolean(employerName && verified === true);
  const avatarInitial =
    (optionalText(initial) ?? employerName)?.charAt(0) || "؟";

  let employerMeta =
    "اطلاعات عملکرد کارفرما ثبت نشده است";

  if (typeof collabsCount === "number" && Number.isFinite(collabsCount)) {
    employerMeta = `${toPersianDigits(collabsCount)} همکاری موفق`;
  } else if (typeof rating === "number" && Number.isFinite(rating)) {
    employerMeta = `امتیاز کارفرما ${toPersianDigits(
      rating.toFixed(1),
    )}`;
  } else if (showVerification) {
    employerMeta = "کارفرمای تأییدشده";
  }

  return (
    <SectionCard
      title="کارفرما"
      icon={<User size={15} aria-hidden="true" />}
    >
      <button type="button" disabled={!hasPublicProfile} onClick={()=>setOpen(true)} aria-label={employerName? `مشاهده پروفایل ${employerName}`: "مشاهده پروفایل کارفرما"} className="group flex w-full items-center gap-3 rounded-xl border border-border-soft bg-white p-3 text-start transition enabled:cursor-pointer enabled:hover:border-peach-5 enabled:hover:bg-peach-8 focus-visible:outline-2 focus-visible:outline-focus-ring">
        <InitialAvatar name={avatarInitial} src={publicProfile?.avatarUrl} role="employer" className="size-12" />

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-body font-bold text-text-primary">
            {employerName ? (
              <span className="break-words group-hover:text-peach-2">{employerName}</span>
            ) : "نام کارفرما در دسترس نیست"}
            {showVerification ? (
              <BadgeCheck
                size={15}
                className="text-peach-2"
                aria-label="کارفرمای تأییدشده"
              />
            ) : null}
          </div>

          <p className="flex items-center gap-1 text-caption text-text-secondary">
            {typeof rating === "number" && Number.isFinite(rating) &&
            collabsCount === undefined ? (
              <Star
                size={12}
                className="fill-status-warning text-status-warning"
                aria-hidden="true"
              />
            ) : null}
            {employerMeta}
          </p>
        </div>
        {hasPublicProfile && <span className="ms-auto grid size-8 shrink-0 place-items-center rounded-lg bg-peach-8 text-peach-2 group-hover:bg-white"><ChevronLeft size={18}/></span>}
      </button>
      {hasPublicProfile && open && (
        <PublicProfileDialog role="employer" viewerRole="seeker" open={open} onClose={() => setOpen(false)} summary={{ ...publicProfile, name: employerName, verified: showVerification, collaborations: collabsCount }} />
      )}
    </SectionCard>
  );
}
