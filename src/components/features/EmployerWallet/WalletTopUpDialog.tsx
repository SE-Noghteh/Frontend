import { useRef, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";

import { useToastStore } from "@/store/ui/useToastStore";

import { formatToman } from "@/utils/formatToman";

import {
  topUpEmployerWallet,
  postingApiErrorMessage,
} from "@/services/Employer/postingApi";

interface WalletTopUpDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  minimumNeeded?: number;
}
export const financeInput = "...";

export function WalletTopUpDialog(
  props: WalletTopUpDialogProps,
) {
  return props.isOpen ? (
    <TopUpContent {...props} />
  ) : null;
}

function TopUpContent({
  onClose,
  onSuccess,
  minimumNeeded = 0,
}: WalletTopUpDialogProps) {
  const toast = useToastStore(s => s.showToast);

  const [confirm, setConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const lock = useRef(false);

  async function submitTopUp() {
    if (lock.current || loading) return;

    lock.current = true;
    setLoading(true);
    setError("");

    try {
      const result = await topUpEmployerWallet();

      if (!result.can_pay) {
        throw new Error(
          "موجودی کیف پول پس از درخواست شارژ همچنان کافی نیست.",
        );
      }

      toast({
        tone: "success",
        title: "موجودی کیف پول به‌روزرسانی شد",
        description: `موجودی فعلی: ${formatToman(
          result.wallet_balance_toman,
        )}`,
      });

      onSuccess?.();
      onClose();
    } catch (reason) {
      setError(postingApiErrorMessage(reason));
    } finally {
      lock.current = false;
      setLoading(false);
    }
  }

  return (
    <Dialog
      isOpen
      title={
        confirm
          ? "تأیید افزایش موجودی"
          : "تکمیل موجودی کیف پول"
      }
      onClose={() => {
        if (!lock.current) onClose();
      }}
      isDismissible={!loading}
    >
      <div
        dir="rtl"
        className="flex min-w-0 flex-col gap-4"
      >
        {!confirm ? (
          <>
            <div className="rounded-xl border border-border-soft bg-background-page p-4">
              <h3 className="font-bold text-label">
                افزایش موجودی برای انتشار آگهی
              </h3>

              {minimumNeeded > 0 ? (
                <p className="mt-3 text-label text-text-secondary">
                  کسری موجودی موردنیاز:
                  {" "}
                  <strong className="text-text-primary">
                    {formatToman(minimumNeeded)}
                  </strong>
                </p>
              ) : (
                <p className="mt-3 text-caption leading-7 text-text-secondary">
                  سرور موجودی کیف پول را بررسی می‌کند و فقط در
                  صورت وجود کسری، آن را تا هزینه انتشار تکمیل
                  خواهد کرد.
                </p>
              )}
            </div>

            <p className="text-caption leading-7 text-text-secondary">
              این قابلیت موقت بک‌اند است و مبلغ دلخواه یا
              پرداخت بانکی دریافت نمی‌کند. اگر موجودی کافی
              باشد، تغییری در آن ایجاد نمی‌شود.
            </p>

            <div className="flex gap-2">
              <Button
                variant="secondary"
                onClick={onClose}
              >
                انصراف
              </Button>

              <Button
                className="flex-1"
                onClick={() => {
                  setError("");
                  setConfirm(true);
                }}
              >
                ادامه
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="rounded-2xl bg-green-7 p-5">
              <p className="font-bold text-label">
                تکمیل موجودی کیف پول
              </p>

              {minimumNeeded > 0 && (
                <p className="mt-3 text-card-title font-bold">
                  {formatToman(minimumNeeded)}
                </p>
              )}
            </div>

            <p className="text-caption leading-7 text-text-secondary">
              با تأیید، درخواست افزایش موقت موجودی به بک‌اند
              ارسال می‌شود. هیچ پرداختی از کارت بانکی یا
              درگاه پرداخت انجام نمی‌شود.
            </p>

            <div className="flex gap-2">
              <Button
                variant="secondary"
                disabled={loading}
                onClick={() => setConfirm(false)}
              >
                بازگشت
              </Button>

              <Button
                className="flex-1"
                loading={loading}
                disabled={loading}
                onClick={() => void submitTopUp()}
              >
                تأیید
              </Button>
            </div>
          </>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-lg bg-error-soft p-3 text-caption text-error"
          >
            {error}
          </p>
        )}
      </div>
    </Dialog>
  );
}