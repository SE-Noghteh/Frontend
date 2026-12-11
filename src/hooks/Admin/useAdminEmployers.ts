
import { useCallback } from "react";

import { getAdminEmployers } from "@/services/Admin/adminReviewService";

import type {
  AdminEmployer,
  AdminEmployerListParams,
} from "@/types/Admin/adminEmployer";

import { useAdminList } from "./useAdminList";

type EmployerStatus = NonNullable<
  AdminEmployerListParams["status"]
>;

type EmployerType = NonNullable<
  AdminEmployerListParams["type"]
>;

export function useAdminEmployers() {
  const list = useAdminList<
    AdminEmployer,
    AdminEmployerListParams
  >({
    fetcher: getAdminEmployers,
    initialParams: {
      type: "all",
      status: "pending_review",
    },
    initialLimit: 20,
  });

  const setStatus = useCallback(
    (status: EmployerStatus) => {
      list.updateParams({ status });
    },
    [list.updateParams],
  );

  const setType = useCallback(
    (type: EmployerType) => {
      list.updateParams({ type });
    },
    [list.updateParams],
  );

  return {
    ...list,
    setStatus,
    setType,
  };
}
