
import { useCallback } from "react";

import { getAdminParents } from "@/services/Admin/adminReviewService";

import type {
  AdminParent,
  AdminParentListParams,
} from "@/types/Admin/adminParent";

import { useAdminList } from "./useAdminList";

type ParentStatus = NonNullable<AdminParentListParams["status"]>;

export function useAdminParents() {
  const list = useAdminList<
    AdminParent,
    AdminParentListParams
  >({
    fetcher: getAdminParents,
    initialParams: {
      status: "pending",
    },
    initialLimit: 20,
  });

  const setStatus = useCallback(
    (status: ParentStatus) => {
      list.updateParams({ status });
    },
    [list.updateParams],
  );

  return {
    ...list,
    setStatus,
  };
}
