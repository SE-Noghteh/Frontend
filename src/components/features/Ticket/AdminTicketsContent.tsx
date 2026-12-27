import { useNavigate } from "react-router-dom";

import { TicketFilters } from "./TicketFilters";
import { TicketPagination } from "./TicketPagination";
import { TicketTable } from "./TicketTable";

import { useAdminTickets } from "@/hooks/Admin/useAdminTickets";

import { AdminPageContainer } from "@/components/features/Admin/shared/AdminPageContainer";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";

export function AdminTicketsContent() {
  const navigate = useNavigate();

  const {
    data,
    loading,
    error,
    status,
    category,
    limit,
    offset,
    nextOffset,
    changeStatus,
    changeCategory,
    changePage,
    changeLimit,
    refresh,
  } = useAdminTickets();

  return (
    <AdminPageContainer>
      <PageHeader
        breadcrumb={[
          { label: "داشبورد", to: "/admin" },
          { label: "پشتیبانی و تیکت‌ها" },
        ]}
        title="پشتیبانی و تیکت‌ها"
        subtitle="مدیریت درخواست‌های پشتیبانی کاربران و پیگیری پاسخ‌ها"
      />

      <section className="rounded-2xl border border-border-decorative bg-surface-card p-4 sm:p-5">
        <h2 className="mb-4 text-section-title font-semibold text-text-primary">
          فیلتر تیکت‌ها
        </h2>

        <TicketFilters
          status={status}
          category={category}
          onStatusChange={changeStatus}
          onCategoryChange={changeCategory}
        />
      </section>

      <section className="overflow-hidden rounded-2xl border border-border-decorative bg-surface-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-decorative px-4 py-4 sm:px-5">
          <div>
            <h2 className="text-section-title font-semibold text-text-primary">
              فهرست تیکت‌ها
            </h2>

            <p className="mt-1 text-caption text-text-secondary">
              درخواست‌های ثبت‌شده توسط کاربران
            </p>
          </div>

          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            className="rounded-lg border border-border-decorative px-4 py-2 text-caption font-semibold text-text-primary transition-colors hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            بروزرسانی
          </button>
        </div>

        {loading ? (
          <div className="flex min-h-56 items-center justify-center">
            <div className="flex items-center gap-3 text-text-secondary">
              <span className="size-5 animate-spin rounded-full border-2 border-border-decorative border-t-action-primary" />
              <span className="text-body">
                در حال دریافت تیکت‌ها...
              </span>
            </div>
          </div>
        ) : error ? (
          <div className="flex min-h-56 flex-col items-center justify-center gap-4 px-4 text-center">
            <p className="text-body text-status-error">{error}</p>

            <button
              type="button"
              onClick={refresh}
              className="rounded-lg bg-brand-peach-soft px-4 py-2 text-caption font-semibold text-text-primary hover:opacity-80"
            >
              تلاش مجدد
            </button>
          </div>
        ) : data.length === 0 ? (
          <div className="flex min-h-56 flex-col items-center justify-center gap-2 px-4 text-center">
            <p className="text-body font-semibold text-text-primary">
              تیکتی پیدا نشد
            </p>

            <p className="text-caption text-text-secondary">
              برای فیلترهای انتخاب‌شده تیکتی وجود ندارد.
            </p>
          </div>
        ) : (
          <>
            <TicketTable
              tickets={data}
              onTicketClick={(ticket) =>
                navigate(`/admin/tickets/${ticket.id}`)
              }
            />

            <TicketPagination
              offset={offset}
              limit={limit}
              currentCount={data.length}
              nextOffset={nextOffset}
              onPageChange={changePage}
              onLimitChange={changeLimit}
            />
          </>
        )}
      </section>
    </AdminPageContainer>
  );
}