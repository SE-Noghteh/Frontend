import { axiosInstance } from "@/services/api/axiosInstance";

/** The category names are the actual values accepted by details.category. */
export async function getEmployerCategories(): Promise<string[]> {
  const { data } = await axiosInstance.get<{ categories?: unknown }>("/categories", { timeout: 15000 });
  if (!Array.isArray(data?.categories) || !data.categories.length || data.categories.some(value => typeof value !== "string" || !value.trim())) {
    throw new Error("فهرست دسته‌بندی‌ها معتبر نیست.");
  }
  return [...new Set(data.categories as string[])];
}
