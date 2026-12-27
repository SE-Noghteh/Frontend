import { useState } from "react";
import { normalizeDigits } from "@/utils/normalizeDigits";
import { AdFormField } from "./AdFormField";

interface Props {
  deadline: string;
  onDeadline: (value: string) => void;
  share?: { label: string; value: number; onChange: (value: number) => void };
}

export function VersionScheduleFields({ deadline, onDeadline, share }: Props) {
  const [shareError, setShareError] = useState("");

  function changeShare(raw: string) {
    const value = Number(normalizeDigits(raw));
    if (!Number.isInteger(value) || value < 0 || value > 100) {
      setShareError("سهم نسخه باید عددی صحیح بین ۱ تا ۱۰۰ باشد.");
      return;
    }
    setShareError("");
    share?.onChange(value);
  }

  return (
    <div className={share ? "grid min-w-0 grid-cols-2 items-start gap-2" : "min-w-0"}>
      <AdFormField compact label="مهلت تحویل" type="date" value={deadline} onChange={onDeadline} />
      {share && (
        <AdFormField
          compact label={share.label} type="number" min={1} max={100} step={1}
          value={share.value > 0 ? String(share.value) : ""} onChange={changeShare} error={shareError}
        />
      )}
    </div>
  );
}
