import { useSeekerIdentity } from "@/hooks/useSeekerCollaboration";
import { ShieldCheck } from "lucide-react";
import { useState, type FormEvent } from "react";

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
  "id" | "title" | "employerName"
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
        <p className="text-caption text-text-secondary">
          {[ad.title, ad.employerName].filter(Boolean).join(" · ")}
        </p>

        <p className="mt-1 text-caption text-text-secondary">
          نمونه‌کارهای مرتبطت را معرفی کن.
        </p>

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

        <Button
          type="submit"
          loading={isSending}
          className="mt-4 w-full md:w-auto"
        >
          {isSending
            ? "در حال ارسال..."
            : "ارسال درخواست"}
        </Button>
      </form>
    </Dialog>
  );
}
