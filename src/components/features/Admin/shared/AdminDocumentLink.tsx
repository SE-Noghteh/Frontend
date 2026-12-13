
import { useState } from "react";
import {
  ExternalLink,
  FileCheck2,
  FileText,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

import type { AdminPrivateDocumentResponse } from "@/types/Admin/adminJobSeeker";

interface AdminDocumentLinkProps {
  title: string;
  available: boolean;
  fetchDocument: () => Promise<AdminPrivateDocumentResponse>;
}

export function AdminDocumentLink({
  title,
  available,
  fetchDocument,
}: AdminDocumentLinkProps) {
  const [documentUrl, setDocumentUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGetDocument = async () => {
    try {
      setLoading(true);
      setError(null);
      setDocumentUrl(null);

      const result = await fetchDocument();

      if (!result.url) {
        throw new Error("Document URL is empty");
      }

      setDocumentUrl(result.url);
    } catch {
      setError("دریافت لینک مدرک ناموفق بود. دوباره تلاش کنید.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-w-0 flex-1 flex-col justify-between gap-4 rounded-2xl border border-border-decorative bg-surface-card p-4 transition-all duration-200 hover:border-ocean-6 hover:shadow-sm sm:min-w-[260px]">
      <div className="flex items-start gap-3">
        <div
          className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${
            available
              ? "bg-ocean-8 text-ocean-3"
              : "bg-surface-disabled text-text-disabled"
          }`}
        >
          {available ? (
            <FileCheck2 size={23} />
          ) : (
            <FileText size={23} />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="text-body font-bold leading-7 text-text-primary">
            {title}
          </h3>

          <div className="mt-1 flex items-center gap-1.5">
            {available ? (
              <>
                <CheckCircle2
                  size={14}
                  className="shrink-0 text-status-success"
                />
                <span className="text-caption font-medium text-status-success">
                  مدرک ثبت شده است
                </span>
              </>
            ) : (
              <>
                <AlertCircle
                  size={14}
                  className="shrink-0 text-text-disabled"
                />
                <span className="text-caption text-text-disabled">
                  مدرکی ثبت نشده است
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {available ? (
        <div className="space-y-3">
          <button
            type="button"
            onClick={handleGetDocument}
            disabled={loading}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-action-primary px-4 py-2.5 text-label font-semibold text-white transition-colors hover:bg-action-hover active:bg-action-pressed disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : (
              <ExternalLink size={17} />
            )}

            {loading ? "در حال دریافت لینک..." : "دریافت لینک مشاهده"}
          </button>

          {documentUrl && (
            <a
              href={documentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-10 items-center justify-center gap-2 rounded-xl border border-border-subtle bg-surface-success px-3 py-2 text-label font-semibold text-status-success transition-colors hover:opacity-80"
            >
              <ExternalLink size={16} />
              باز کردن مدرک در صفحه جدید
            </a>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-status-error bg-surface-error p-3">
              <AlertCircle
                size={17}
                className="mt-0.5 shrink-0 text-status-error"
              />
              <p className="text-caption leading-6 text-status-error">
                {error}
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-xl bg-surface-disabled px-3 py-2.5 text-center">
          <span className="text-caption text-text-disabled">
            امکان دریافت این مدرک وجود ندارد.
          </span>
        </div>
      )}
    </div>
  );
}
