import { useSeekerIdentity } from "@/hooks/useSeekerCollaboration";
import { ShieldCheck, ArrowLeft } from "lucide-react";
import { useState, type FormEvent } from "react";

import { InitialAvatar } from "@/components/ui/InitialAvatar";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { seekerApiError } from "@/services/Seeker/seekerCollaborationApi";
import { useToastStore } from "@/store/ui/useToastStore";
import type { SeekerAd } from "@/types/Seeker/seeker";
import { cn } from "@/utils/cn";

const MESSAGE_PLACEHOLDER =
  "توضیحات درخواست را بنویس...";


type ApplyDialogAd = Pick<
  SeekerAd,
  "id" | "title" | "employerName" | "employerAvatarUrl"
>;

interface ApplyDialogProps {
  isOpen: boolean;
  ad: ApplyDialogAd;
  onSubmit: (message: string) => Promise<string>;
  onClose: () => void;
}

export function ApplyDialog({
  isOpen,
  ad,
  onSubmit,
  onClose,
}: ApplyDialogProps) {
  const [message, setMessage] = useState("");
  const identity = useSeekerIdentity();

  const [isSending, setIsSending] = useState(false);

  const showToast = useToastStore(
    (state) => state.showToast,
  );

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    if (isSending) return;

    setIsSending(true);

    try {
      const requestId = await onSubmit(message.trim());
      if (!requestId) {
        showToast({
          tone: "error",
          title: "درخواست ثبت نشد",
          description:
            "ممکن است قبلاً برای این آگهی درخواست داده باشی یا مهلت آن تمام شده باشد",
        });
        return;
      }

      setMessage("");
      onClose();
      showToast({
        tone: "success",
        title: "درخواست ثبت شد",
        description:
          "درخواست برای کارفرما ارسال شد.",
      });
    } catch (error) {
      showToast({tone: "error", title: "ارسال انجام نشد", description: seekerApiError(error)});
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      title="ارسال درخواست"
      onClose={onClose}
      isDismissible={!isSending}
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="flex items-center gap-3 rounded-2xl border border-peach-6 bg-peach-8 p-3.5">
          <InitialAvatar role="employer" name={ad.employerName} src={ad.employerAvatarUrl} className="size-12 text-lg"/>
          <div className="min-w-0 flex-1"><p className="text-caption text-text-secondary">درخواست برای</p><p className="break-words font-bold text-blue">{ad.employerName || "کارفرما"}</p><p className="mt-1 break-words text-caption text-text-secondary">{ad.title}</p></div>
        </div>
        <p className="mt-3 text-caption text-text-secondary">نمونه‌کارهای مرتبطت را معرفی کن.</p>

        <label
          htmlFor="apply-message"
          className="mt-4 mb-1.5 block text-label font-bold text-text-primary"
        >
          پیام برای کارفرما
        </label>

        <textarea
          id="apply-message"
          value={message}
          rows={4}
          maxLength={2000}
          placeholder={MESSAGE_PLACEHOLDER}
          onChange={(event) => {
            setMessage(event.target.value);
          }}
          className={cn(
            "w-full resize-none rounded-xl border bg-white p-3 text-label leading-7 text-text-primary placeholder:text-text-secondary focus:placeholder:opacity-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
            "border-ocean-blue",
          )}
        />

        {identity.data?.parent_approval_required === true && <p className="mt-4 flex items-center gap-2 rounded-xl bg-error-soft px-3 py-3 text-caption text-text-primary">
          <ShieldCheck
            size={16}
            aria-hidden="true"
            className="shrink-0 text-error"
          />
          تأیید والد در مرحله نهایی‌شدن قرارداد انجام می‌شود.
        </p>}

        <div className="mt-5 flex flex-wrap items-center justify-end gap-3 border-t border-border-soft pt-4">
        <Button type="button" variant="secondary" disabled={isSending} onClick={onClose}>انصراف</Button>
        <Button type="submit" loading={isSending} className="min-w-40" endIcon={<ArrowLeft size={17}/>}>
          {isSending
            ? "در حال ارسال..."
            : "ارسال درخواست"}
        </Button>
        </div>
      </form>
    </Dialog>
  );
}
