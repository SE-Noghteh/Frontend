import { axiosInstance } from "@/services/api/axiosInstance";

let cachedSkills: Promise<string[]> | null = null;

export function getEmployerSkills(): Promise<string[]> {
  if (!cachedSkills) {
    cachedSkills = axiosInstance
      .get<{ skills?: string[] }>("/skills")
      .then(({ data }) => {
        const skills = Array.isArray(data?.skills)
          ? data.skills.filter((skill): skill is string => typeof skill === "string" && skill.trim().length > 0)
          : [];
        if (!skills.length) throw new Error("فهرست مهارت‌ها از سرور خالی یا نامعتبر است.");
        return [...new Set(skills)];
      })
      .catch((error: unknown) => {
        cachedSkills = null;
        throw error;
      });
  }
  return cachedSkills;
}
