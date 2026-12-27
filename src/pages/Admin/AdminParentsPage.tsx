import { AdminPageContainer } from "@/components/features/Admin/shared/AdminPageContainer";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { AdminListState } from "@/components/features/Admin/shared/AdminListState";
import AdminPagination from "@/components/features/Admin/shared/AdminPagination";

import { ParentFilters } from "@/components/features/Admin/parents/ParentFilters";
import { ParentsTable } from "@/components/features/Admin/parents/ParentsTable";

import { useAdminParents } from "@/hooks/Admin/useAdminParents";
import type { AdminListStatus } from "@/types/Admin/adminJobSeeker";

export function AdminParentsPage() {
    const {
        data,
        total,
        loading,
        error,
        params,
        offset,
        limit,
        setStatus,
        changePage,
        changeLimit,
        refresh,
      } = useAdminParents();
  const isEmpty = !loading && !error && data.length === 0;

  return (
    <AdminPageContainer>
      <PageHeader
        breadcrumb={[
          { label: "داشبورد", to: "/admin" },
          { label: "والدین" },
        ]}
        title="مدیریت والدین"
        subtitle="مشاهده اطلاعات والدین و وضعیت بررسی آن‌ها"
      />

      <ParentFilters
        status={params.status ?? "pending"}
        onStatusChange={(status) =>
          setStatus(status as AdminListStatus)
        }
      />

      {loading || error || isEmpty ? (
        <AdminListState
          loading={loading}
          error={error}
          isEmpty={isEmpty}
          emptyMessage="والدی با این وضعیت پیدا نشد."
          onRetry={refresh}
        />
      ) : (
        <ParentsTable data={data} />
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