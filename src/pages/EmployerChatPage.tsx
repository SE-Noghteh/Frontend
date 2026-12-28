import { PageHeader } from "@/components/shared/PageHeader/PageHeader";

/** Both the dashboard navigation and collaboration card open this page.
 * Conversation content can be added here without changing either entry point.
 */
export default function EmployerChatPage() {
  return <main dir="rtl" className="flex min-w-0 flex-col gap-5 pb-6 lg:gap-6">
    <PageHeader breadcrumb={[{ label: "گفت‌وگوها" }]} title="گفت‌وگوها" />
    <section aria-label="گفت‌وگوها" className="min-h-[60vh] rounded-2xl border border-border-soft bg-white" />
  </main>;
}
