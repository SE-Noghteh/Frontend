import RealWorkList from "@/components/features/Agreement/RealWorkList";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
export default function CollabsPage(){return <main dir="rtl" className="flex min-w-0 flex-col gap-5"><PageHeader breadcrumb={[{label:"همکاری‌ها"}]} title="همکاری‌ها" subtitle="پرداخت‌ها و پیشرفت همکاری‌های تأییدشده را پیگیری کنید."/><RealWorkList role="employer" phase="collaborations"/></main>;}
