import { AdminPageContainer } from "@/components/features/Admin/shared/AdminPageContainer";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { AdminListState } from "@/components/features/Admin/shared/AdminListState";
import AdminPagination from "@/components/features/Admin/shared/AdminPagination";

import { JobSeekerFilters } from "@/components/features/Admin/job-seekers/JobSeekerFilters";
import { JobSeekersTable } from "@/components/features/Admin/job-seekers/JobSeekersTable";

import { useAdminJobSeekers } from "@/hooks/Admin/useAdminJobSeekers";
import type { AdminListStatus } from "@/types/Admin/adminJobSeeker";

export function AdminJobSeekersPage() {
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
      } = useAdminJobSeekers();

  const isEmpty = !loading && !error && data.length === 0;

  return (
    <AdminPageContainer>
      <PageHeader
        breadcrumb={[
          { label: "داشبورد", to: "/admin" },
          { label: "کارجویان" },
        ]}
        title="مدیریت کارجویان"
        subtitle="مشاهده و بررسی اطلاعات ثبت‌نام کارجویان"
      />

      <JobSeekerFilters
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
          emptyMessage="کارجویی با این وضعیت پیدا نشد."
          onRetry={refresh}
        />
      ) : (
        <JobSeekersTable data={data} />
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