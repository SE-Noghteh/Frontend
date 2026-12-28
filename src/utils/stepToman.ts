import type { KeyboardEvent } from "react";
import { normalizeDigits } from "./normalizeDigits";

export const TOMAN_STEP = 10_000;

export function stepToman(event: KeyboardEvent<HTMLInputElement>, onChange: (value: string) => void) {
  if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
  event.preventDefault();
  const raw = normalizeDigits(event.currentTarget.value).replace(/[٬,\s]/g, "");
  const amount = /^\d+$/.test(raw) ? Number(raw) : 0;
  const next = Math.max(0, amount + (event.key === "ArrowUp" ? TOMAN_STEP : -TOMAN_STEP));
  if (Number.isSafeInteger(next)) onChange(String(next));
}
