import {
    AlertCircle,
    Inbox,
    LoaderCircle,
  } from "lucide-react";
  import { Button } from "@/components/ui/Button";
  
  interface AdminListStateProps {
    loading?: boolean;
    error?: string | null;
    isEmpty?: boolean;
    emptyMessage?: string;
    onRetry?: () => void;
  }
  
  export function AdminListState({
    loading = false,
    error = null,
    isEmpty = false,
    emptyMessage = "موردی برای نمایش وجود ندارد.",
    onRetry,
  }: AdminListStateProps) {
    if (loading) {
      return (
        <div
          className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-2xl border border-border-decorative bg-surface-card"
          role="status"
          aria-live="polite"
        >
          <div className="flex size-14 items-center justify-center rounded-2xl bg-ocean-8 text-ocean-3">
            <LoaderCircle size={28} className="animate-spin" />
          </div>
          <p className="text-body font-medium text-text-secondary">
            در حال دریافت اطلاعات...
          </p>
        </div>
      );
    }
  
    if (error) {
      return (
        <div
          className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-2xl border border-error/20 bg-error-soft px-5 text-center"
          role="alert"
        >
          <div className="flex size-14 items-center justify-center rounded-2xl bg-white text-status-error">
            <AlertCircle size={28} />
          </div>
  
          <p className="text-body font-medium text-status-error">{error}</p>
  
          {onRetry && (
            <Button
              variant="secondary"
              color="error"
              size="sm"
              onClick={onRetry}
            >
              تلاش مجدد
            </Button>
          )}
        </div>
      );
    }
  
    if (isEmpty) {
      return (
        <div className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-2xl border border-border-decorative bg-surface-card px-5 text-center">
          <div className="flex size-16 items-center justify-center rounded-2xl bg-brand-peach-pale text-peach-3">
            <Inbox size={30} />
          </div>
  
          <div className="flex flex-col gap-2">
            <h3 className="text-card-title font-bold text-text-primary">
              فهرست خالی است
            </h3>
            <p className="text-label text-text-secondary">
              {emptyMessage}
            </p>
          </div>
        </div>
      );
    }
  
    return null;
  }