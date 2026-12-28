import { addDays, getTodayISO } from "@/utils/dateValidation";
import { formatAdDeadline } from "@/utils/employerAdStatus";
const today = getTodayISO();
const deadlineOffsets: Record<string, number> = { "1": 7, "2": 14, "6": 21 };
export function getActiveMockAdDates(id: string) {
  const offset = deadlineOffsets[id.replace(/^mock-/, "")];
  if (offset === undefined) return undefined;
  return { deadline: formatAdDeadline(addDays(today, offset)), startDate: addDays(today, offset + 1), deliveryDate: addDays(today, offset + 14) };
}
