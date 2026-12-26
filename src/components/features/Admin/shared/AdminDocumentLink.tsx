import { useState } from "react";
import { ExternalLink, FileText, AlertCircle } from "lucide-react";

import { Button } from "@/components/ui/Button";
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
    <div className="flex min-w-0 flex-1 flex-col justify-between gap-2.5 rounded-xl border border-border-decorative bg-surface-card p-2.5 transition-colors duration-150 hover:border-ocean-5 hover:bg-brand-peach-pale/50 sm:min-w-[220px]">
      <div className="flex items-center gap-2.5">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-ocean-3 text-white">
          <FileText size={18} />
        </div>

        <h3 className="min-w-0 text-label font-bold leading-6 text-text-primary">
          {title}
        </h3>
      </div>

      {available ? (
        <div className="space-y-1.5">
          <Button
            type="button"
            variant="primary"
            color="blue"
            size="sm"
            loading={loading}
            fullWidth
            startIcon={<ExternalLink size={15} />}
            onClick={handleGetDocument}
          >
            {loading ? "در حال دریافت لینک..." : "دریافت لینک مشاهده"}
          </Button>

          {documentUrl && (
            <a
              href={documentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-8 items-center justify-center gap-2 rounded-lg border border-green-5 bg-surface-success px-3 py-1.5 text-caption font-semibold text-status-success transition-opacity hover:opacity-80"
            >
              <ExternalLink size={14} />
              باز کردن مدرک
            </a>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-status-error bg-surface-error p-2">
              <AlertCircle
                size={15}
                className="mt-0.5 shrink-0 text-status-error"
              />
              <p className="text-caption leading-5 text-status-error">
                {error}
              </p>
            </div>
          )}
        </div>
      ) : (
        <p className="rounded-lg bg-surface-disabled px-3 py-2 text-center text-caption text-text-disabled">
          مدرکی برای نمایش در دسترس نیست.
        </p>
      )}
    </div>
  );
}