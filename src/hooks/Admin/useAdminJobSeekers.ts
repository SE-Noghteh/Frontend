
import { useCallback } from "react";

import { getAdminJobSeekers } from "@/services/Admin/adminReviewService";

import type {
  AdminJobSeeker,
  AdminJobSeekerListParams,
  AdminListStatus,
} from "@/types/Admin/adminJobSeeker";

import { useAdminList } from "./useAdminList";

export function useAdminJobSeekers() {
  const list = useAdminList<
    AdminJobSeeker,
    AdminJobSeekerListParams
  >({
    fetcher: getAdminJobSeekers,
    initialParams: {
      status: "pending",
    },
    initialLimit: 20,
  });

  const setStatus = useCallback(
    (status: AdminListStatus) => {
      list.updateParams({ status });
    },
    [list.updateParams],
  );

  return {
    ...list,
    setStatus,
  };
}
