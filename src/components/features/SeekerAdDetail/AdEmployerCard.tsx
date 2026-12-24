import { InitialAvatar } from "@/components/ui/InitialAvatar";
import { useState } from "react";
import { PublicProfileDialog, type Summary } from "@/components/features/Profile/PublicProfileDialog";
import { BadgeCheck, Star, User } from "lucide-react";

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
      <div className="flex items-center gap-3">
        <InitialAvatar name={avatarInitial} src={publicProfile?.avatarUrl} role="employer" className="size-10 bg-ocean-8! text-ocean-3!" />

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-body font-bold text-text-primary">
            {employerName ? (
              <button type="button" onClick={() => setOpen(true)} className="cursor-pointer hover:underline">
                {employerName}
              </button>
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
      </div>
      {hasPublicProfile && (
        <button type="button" onClick={() => setOpen(true)} className="mt-3 cursor-pointer text-label font-medium text-peach-2 hover:underline">مشاهده پروفایل کارفرما</button>
      )}
      {hasPublicProfile && open && (
        <PublicProfileDialog role="employer" viewerRole="seeker" open={open} onClose={() => setOpen(false)} summary={{ ...publicProfile, name: employerName, verified: showVerification, collaborations: collabsCount }} />
      )}
    </SectionCard>
  );
}
