import { useQuery } from "@tanstack/react-query";
import { getRoleToken } from "@/services/api/session";
import * as api from "@/services/Seeker/seekerPassportApi";

export const passportKey = (token: string | null) => ["seeker-passport", token] as const;
export function usePassportQuery<T>(key: string, fetcher: (signal?: AbortSignal) => Promise<T>, enabled = true) {
  const token = getRoleToken("jobseeker");
  return useQuery({ queryKey: [...passportKey(token), key], queryFn: ({ signal }) => fetcher(signal), enabled: !!token && enabled, retry: false });
}
export function useSeekerPassport() {
  const identity = usePassportQuery("identity", api.getPassportIdentity);
  const about = usePassportQuery("about", api.getAboutMe);
  const skills = usePassportQuery("skills", api.getPassportSkills);
  const declared = usePassportQuery("declared-skills", api.getDeclaredProfileSkills);
  const activity = usePassportQuery("activity", api.getPassportActivity);
  const collaborations = usePassportQuery("collaborations", api.getPassportCollaborations);
  const reviews = usePassportQuery("reviews", api.getPassportReviews);
  const portfolio = usePassportQuery("portfolio", api.getPortfolio);
  return { identity, about, skills, declared, activity, collaborations, reviews, portfolio };
}
