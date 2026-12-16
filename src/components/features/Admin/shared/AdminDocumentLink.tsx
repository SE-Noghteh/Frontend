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
    <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 rounded-xl border border-border-decorative bg-surface-card p-3 transition-colors duration-150 hover:border-ocean-6 sm:min-w-[240px]">
      <div className="flex items-center gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-ocean-8 text-ocean-3">
          <FileText size={20} />
        </div>

        <h3 className="min-w-0 text-label font-bold leading-6 text-text-primary">
          {title}
        </h3>
      </div>

      {available ? (
        <div className="space-y-2">
          <Button
            type="button"
            variant="primary"
            color="blue"
            size="sm"
            loading={loading}
            fullWidth
            startIcon={<ExternalLink size={16} />}
            onClick={handleGetDocument}
          >
            {loading ? "در حال دریافت لینک..." : "دریافت لینک مشاهده"}
          </Button>

          {documentUrl && (
            <a
              href={documentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-9 items-center justify-center gap-2 rounded-lg border border-border-subtle bg-surface-success px-3 py-2 text-caption font-semibold text-status-success transition-opacity hover:opacity-80"
            >
              <ExternalLink size={15} />
              باز کردن مدرک
            </a>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-status-error bg-surface-error p-2.5">
              <AlertCircle
                size={16}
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