import { useQuery } from "@tanstack/react-query";
import { fetchParentFinance } from "@/services/Parent/parentFinanceApi";

/** In the dashboard's existing role/account query namespace (also cleared on logout). */
export function useParentFinance(parentId: number) {
  return useQuery({
    queryKey: ["parent-dashboard", parentId, "finance"],
    queryFn: ({ signal }) => fetchParentFinance(signal),
    retry: false,
    staleTime: 15_000,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });
}
