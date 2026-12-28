import { useQueries, useQuery } from "@tanstack/react-query";
import { getWork, listWork, workKey, workToken } from "@/services/Collaboration/workApi";
import { agreementFromApi, getEmployerAgreements } from "@/services/Employer/agreementApi";
import { getEmployerPostings } from "@/services/Employer/postingApi";
import { listSeekerAgreements } from "@/services/Seeker/seekerCollaborationApi";
import { buildCalendarSchedule, type CalendarRole } from "./calendarSchedule";

export function useCalendarSchedule(role: CalendarRole) {
  const token = workToken(role);
  const key = workKey(role, "collaborations");
  const works = useQuery({
    queryKey: key,
    queryFn: () => listWork(role, "collaborations"),
    enabled: Boolean(token),
  });
  const details = useQueries({
    queries: (works.data ?? []).map(work => ({
      queryKey: [...key, work.id],
      queryFn: () => getWork(role, "collaborations", work.id),
    })),
  });
  const contracts = useQuery({
    queryKey: ["calendar-contracts", role, token],
    queryFn: async () => role === "employer"
      ? getEmployerAgreements()
      : (await listSeekerAgreements()).map(agreementFromApi),
    enabled: Boolean(token),
  });
  const postings = useQuery({
    queryKey: ["employer-home-postings", token],
    queryFn: () => getEmployerPostings(token ?? undefined),
    enabled: Boolean(token) && role === "employer",
  });
  const sources = [works, ...details, contracts, ...(role === "employer" ? [postings] : [])];
  const failed = sources.filter(source => source.isError);
  return {
    hasSession: Boolean(token),
    loading: Boolean(token) && sources.some(source => source.isPending),
    failed: failed.length > 0,
    retry: () => { failed.forEach(source => void source.refetch()); },
    entries: buildCalendarSchedule(
      role,
      details.flatMap(result => result.data ? [result.data] : []),
      (contracts.data ?? []).filter(contract => contract.opportunityType === "internship"),
      role === "employer" ? postings.data ?? [] : [],
    ),
  };
}
