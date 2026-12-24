import { useQuery } from "@tanstack/react-query";
import { getRoleToken } from "@/services/api/session";
import { fetchProfile, type ProfileRole } from "@/services/Profile/profileApi";
import { photoKey, useProfilePhoto } from "./useProfilePhoto";
export function useAccountProfilePhoto(role?: ProfileRole) {
  const token = role ? getRoleToken(role === "seeker" ? "jobseeker" : "employer") : null;
  const query = useQuery({queryKey: ["account-profile", role, token], queryFn: ({signal}) => fetchProfile(role!, token!, signal), enabled: !!role && !!token, retry: false, staleTime: 0, gcTime: 0});
  const profile = query.data;
  return useProfilePhoto(token && profile && profile.data.id != null ? photoKey(profile.kind, String(profile.data.id)) : undefined);
}
