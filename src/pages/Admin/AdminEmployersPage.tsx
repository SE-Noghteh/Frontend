import { AdminPageContainer } from "@/components/features/Admin/shared/AdminPageContainer";
import { AdminPageHeader } from "@/components/features/Admin/shared/AdminPageHeader";
import { AdminListState } from "@/components/features/Admin/shared/AdminListState";
import AdminPagination from "@/components/features/Admin/shared/AdminPagination";

import { EmployerFilters } from "@/components/features/Admin/employers/EmployerFilters";
import { EmployersTable } from "@/components/features/Admin/employers/EmployersTable";

import { useAdminEmployers } from "@/hooks/Admin/useAdminEmployers";

import type {
  AdminEmployerListStatus,
  AdminEmployerType,
} from "@/types/Admin/adminEmployer";

export function AdminEmployersPage() {
    const {
        data,
        total,
        loading,
        error,
        params,
        offset,
        limit,
        setStatus,
        setType,
        changePage,
        changeLimit,
        refresh,
      } = useAdminEmployers();

  const isEmpty = !loading && !error && data.length === 0;

  return (
    <AdminPageContainer>
      <AdminPageHeader
        title="مدیریت کارفرمایان"
        description="مشاهده اطلاعات و وضعیت بررسی کارفرمایان"
      />

      <EmployerFilters
        status={params.status ?? "pending_review"}
        type={params.type ?? "all"}
        onStatusChange={(status) =>
          setStatus(status as AdminEmployerListStatus)
        }
        onTypeChange={(type) =>
          setType(type as AdminEmployerType | "all")
        }
      />

      {loading || error || isEmpty ? (
        <AdminListState
          loading={loading}
          error={error}
          isEmpty={isEmpty}
          emptyMessage="کارفرمایی با این مشخصات پیدا نشد."
          onRetry={refresh}
        />
      ) : (
        <EmployersTable data={data} />
      )}

    <AdminPagination
    total={total}
    limit={limit}
    offset={offset}
    onPageChange={changePage}
    onLimitChange={changeLimit}
    />
    </AdminPageContainer>
  );
}