import { normalizeDigits } from "@/utils/normalizeDigits";
import { AdFormField } from "./AdFormField";

interface Props {
  deadline: string;
  deadlineError?: string;
  onDeadline: (value: string) => void;
  share?: { label: string; value: number; error?: string; onChange: (value: number) => void };
}

export function VersionScheduleFields({ deadline, deadlineError, onDeadline, share }: Props) {
  function changeShare(raw: string) {
    const value = Number(normalizeDigits(raw));
    if (Number.isFinite(value)) share?.onChange(Math.min(value, 100));
  }

  return (
    <div className={share ? "grid min-w-0 grid-cols-2 items-start gap-2" : "min-w-0"}>
      <AdFormField compact label="مهلت تحویل" required type="date" value={deadline} onChange={onDeadline} error={deadlineError} />
      {share && (
        <AdFormField
          compact label={share.label} required type="number" min={1} max={100} step={1}
          value={share.value !== 0 ? String(share.value) : ""} onChange={changeShare} error={share.error}
        />
      )}
    </div>
  );
}
