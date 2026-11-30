import { useRef, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  Trash2,
  Users,
} from "lucide-react";

import { AdKindTag } from "@/components/features/SeekerAds/AdKindTag";
import { EmployerAdStatus } from "./EmployerAdStatus";

import { Button, ButtonLink } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { InitialAvatar } from "@/components/ui/InitialAvatar";

import type { EmployerAd } from "@/types/Employer/employer";

import {
  getEffectiveAdStatus,
  formatAdDeadline,
  collaborationPath,
  republishPath,
} from "@/utils/employerAdStatus";

import {
  deletePosting,
  postingApiErrorMessage,
} from "@/services/Employer/postingApi";

import { useToastStore } from "@/store/ui/useToastStore";

interface EmployerAdCardProps {
  ad: EmployerAd;
  onDeleted?: () => void;
}

export function EmployerAdCard({
  ad,
  onDeleted,
}: EmployerAdCardProps) {
  const status = getEffectiveAdStatus(ad);

  const showToast = useToastStore(state => state.showToast);

  const isBackend =
    "source" in ad && ad.source === "backend";

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const deleteLock = useRef(false);

  const detailPath = isBackend
    ? `/employer/ads/${ad.id}/published?source=backend&kind=${ad.kind}&view=detail`
    : `/employer/ads/${ad.id}`;

  const republishTo = isBackend
    ? `/employer/ads/create?republish=${encodeURIComponent(ad.id)}&source=backend&kind=${ad.kind}`
    : republishPath(ad.id);

  async function handleDelete() {
    if (deleteLock.current || deleting) return;

    const id = Number(ad.id);

    if (!Number.isSafeInteger(id) || id < 1) {
      setDeleteError("شناسه آگهی معتبر نیست.");
      return;
    }

    deleteLock.current = true;
    setDeleting(true);
    setDeleteError("");

    try {
      await deletePosting(ad.kind, id);

      setDeleteOpen(false);

      showToast({
        tone: "success",
        title: "آگهی حذف شد",
        description: `آگهی «${ad.title}» با موفقیت حذف شد.`,
      });

      // Refresh the server-backed list only after successful deletion.
      onDeleted?.();

    } catch (error) {
      setDeleteError(postingApiErrorMessage(error));

    } finally {
      deleteLock.current = false;
      setDeleting(false);
    }
  }

  return (
    <>
      <article className="flex flex-col gap-4 rounded-2xl border border-border-soft bg-white p-4 transition-shadow hover:shadow-sm lg:p-5">

        {/* Title and status */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-card-title font-bold text-text-primary">
            {ad.title}
          </h2>

          <EmployerAdStatus status={status} />
        </div>

        {/* Ad information */}
        <div className="flex flex-wrap items-center gap-3 text-caption text-text-secondary">
          <AdKindTag kind={ad.kind} />

          {ad.deadline && (
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays size={15} aria-hidden="true" />
              مهلت: {formatAdDeadline(ad.deadline)}
            </span>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-col gap-4 border-t border-border-soft pt-4 md:flex-row md:items-center md:justify-between">

          {/* Applicants */}
          {!isBackend && (
            <div className="flex flex-wrap items-center gap-3">

              {ad.applicants.length > 0 && (
                <div className="flex items-center">
                  {ad.applicants.slice(0, 3).map((applicant, index) => (
                    <div
                      key={applicant.id}
                      className={index > 0 ? "-ms-2" : ""}
                    >
                      <InitialAvatar
                        name={applicant.name}
                        role="seeker"
                        className="size-8 border-2 border-white text-caption bg-green-7! text-text-primary!"
                      />
                    </div>
                  ))}
                </div>
              )}

              <span className="inline-flex items-center gap-1.5 text-label text-text-secondary">
                <Users size={15} aria-hidden="true" />
                {ad.applicantsCount.toLocaleString("fa-IR")} درخواست
              </span>

              {ad.newApplicantsCount > 0 && (
                <span className="rounded-lg bg-success-soft px-2 py-1 text-caption font-medium text-success">
                  {ad.newApplicantsCount.toLocaleString("fa-IR")}
                  {" "}
                  {status === "published" ? "جدید" : "بررسی‌نشده"}
                </span>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-2">

            <ButtonLink
              to={detailPath}
              variant="secondary"
              size="sm"
              fullWidth
              className="sm:w-auto"
              endIcon={<ChevronLeft size={16} />}
            >
              مشاهده آگهی
            </ButtonLink>

            {!isBackend && status === "collaboration" && (
              <ButtonLink
                to={collaborationPath(ad.id)}
                size="sm"
                fullWidth
                className="sm:w-auto"
              >
                مشاهده همکاری
              </ButtonLink>
            )}

            {(status === "expired" || status === "closed") && (
              <ButtonLink
                to={republishTo}
                size="sm"
                fullWidth
                className="sm:w-auto"
              >
                انتشار دوباره
              </ButtonLink>
            )}

            {/* Backend delete action */}
            {isBackend && (
              <Button
                variant="secondary"
                color="error"
                size="sm"
                startIcon={<Trash2 size={15} />}
                disabled={deleting}
                onClick={() => {
                  setDeleteError("");
                  setDeleteOpen(true);
                }}
              >
                حذف آگهی
              </Button>
            )}

          </div>
        </div>
      </article>

      {/* Delete confirmation */}
      <Dialog
        isOpen={deleteOpen}
        title="حذف آگهی"
        onClose={() => {
          if (!deleting) {
            setDeleteOpen(false);
            setDeleteError("");
          }
        }}
        isDismissible={!deleting}
      >
        <div dir="rtl" className="flex flex-col gap-4">

          <div className="rounded-xl border border-error/20 bg-error-soft p-4">
            <p className="font-bold text-label text-error">
              آیا از حذف این آگهی مطمئن هستید؟
            </p>

            <p className="mt-2 text-label text-text-secondary">
              آگهی «{ad.title}» برای همیشه از حساب شما حذف خواهد شد.
              این عملیات قابل بازگشت نیست.
            </p>

            {ad.kind === "work" && (
              <p className="mt-2 text-caption text-text-secondary">
                پیوست‌های مربوط به این آگهی نیز توسط سرور حذف خواهند شد.
              </p>
            )}
          </div>

          {deleteError && (
            <p
              role="alert"
              className="rounded-lg bg-error-soft p-3 text-caption text-error"
            >
              {deleteError}
            </p>
          )}

          <div className="flex gap-2">

            <Button
              variant="secondary"
              fullWidth
              disabled={deleting}
              onClick={() => {
                setDeleteOpen(false);
                setDeleteError("");
              }}
            >
              انصراف
            </Button>

            <Button
              color="error"
              fullWidth
              loading={deleting}
              disabled={deleting}
              onClick={() => void handleDelete()}
            >
              تأیید و حذف
            </Button>

          </div>
        </div>
      </Dialog>
    </>
  );
}