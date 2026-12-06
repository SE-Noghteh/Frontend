
import { Notice } from "@/components/ui/Notice";

interface AdPublishStepProps {
  fee: number;
  balance: number;
  error?: string;
}

export function AdPublishStep({
  fee,
  balance,
  error,
}: AdPublishStepProps) {
  const sufficient = balance >= fee;

  const formatMoney = (value: number) =>
    `${value.toLocaleString("fa-IR")} تومان`;

  return (
    <div className="flex flex-col gap-5">

      <h2 className="text-card-title font-bold">
        پرداخت و انتشار
      </h2>

      <div className="rounded-xl border border-border-soft bg-background-page p-4">

        <h3 className="mb-4 font-bold">
          هزینه انتشار آگهی
        </h3>

        <div className="flex flex-col gap-4 text-label">

          <div className="flex justify-between gap-3">
            <span>هزینه انتشار</span>
            <strong>{formatMoney(fee)}</strong>
          </div>

          <div className="flex justify-between gap-3">
            <span>موجودی کیف پول</span>
            <strong>{formatMoney(balance)}</strong>
          </div>

          <div className="flex justify-between gap-3 border-t border-border-soft pt-3">
            <span>موجودی پس از پرداخت</span>
            <strong>
              {sufficient
                ? formatMoney(balance - fee)
                : "—"}
            </strong>
          </div>

        </div>

      </div>

      <Notice tone={sufficient ? "success" : "error"}>
        {sufficient
          ? "موجودی کیف پول برای انتشار آگهی کافی است."
          : "موجودی کیف پول کافی نیست."}
      </Notice>
      {error && <Notice tone="error">{error}</Notice>}

    </div>
  );
}
