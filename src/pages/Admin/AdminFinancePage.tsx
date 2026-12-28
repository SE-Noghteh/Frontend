import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminApiClient } from "@/services/Admin/adminApiClient";
import { getRoleToken } from "@/services/api/session";
import { AdminPageContainer } from "@/components/features/Admin/shared/AdminPageContainer";
import { AdminPageHeader } from "@/components/features/Admin/shared/AdminPageHeader";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Dialog } from "@/components/ui/Dialog";
import { TabPills } from "@/components/ui/TabPills";
import { formatToman, formatJalaliDate } from "@/utils/formatToman";

const tabs = [
  { value: "withdrawals", label: "برداشت‌ها" }, { value: "destinations", label: "مقصدهای بانکی" },
  { value: "top-ups", label: "شارژها" }, { value: "ledger", label: "دفتر کل" },
] as const;
type Tab = typeof tabs[number]["value"];
type Row = {
  id: number | string;
  amount_toman?: number;
  owner_id?: number;
  employer_id?: number;
  side?: string;
  kind?: string;
  status?: string;
  simulated?: boolean;
  holder_name?: string;
  masked_number?: string;
  masked_destination?: string;
  verification_status?: string;
  reference?: string;
  created_at?: string;
};
type Decision = { kind: "withdrawal" | "destination"; id: number; status: "completed" | "verified" | "rejected" };
const decisionLabels = { completed: "تکمیل برداشت آزمایشی", verified: "تأیید مقصد بانکی", rejected: "رد مقصد بانکی" };

export function AdminFinancePage() {
  const client = useQueryClient();
  const token = getRoleToken("admin");
  const [tab, setTab] = useState<Tab>("withdrawals");
  const [offset, setOffset] = useState(0);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [notice, setNotice] = useState("");
  const query = useQuery({
    queryKey: ["admin-finance", token, tab, offset],
    queryFn: async ({ signal }) => (await adminApiClient.get<Row[]>(`/admin/finance/${tab}`, { params: { limit: 20, offset }, signal })).data,
    enabled: !!token,
  });
  const mutation = useMutation({
    mutationFn: async ({ action, reason, reference }: { action: Decision | { kind: "settlement"; id: number }; reason: string; reference?: string }) => {
      if (action.kind === "settlement") {
        await adminApiClient.post(`/admin/finance/contracts/${action.id}/partial-settlement`, { reason });
      } else {
        const path = action.kind === "withdrawal" ? `withdrawals/${action.id}/decision` : `destinations/${action.id}/review`;
        await adminApiClient.put(`/admin/finance/${path}`, { status: action.status, reason, verification_reference: reference });
      }
    },
    onSuccess: async () => {
      setNotice("عملیات مالی در سامانه ثبت شد.");
      setDecision(null);
      await client.invalidateQueries({ queryKey: ["admin-finance", token] });
    },
  });
  return <AdminPageContainer>
    <AdminPageHeader title="مدیریت مالی" description="بررسی تراکنش‌ها، برداشت‌ها و مقصدهای بانکی" />
    {notice && <p role="status">{notice}</p>}
    <TabPills tabs={[...tabs]} value={tab} onChange={value => { setTab(value); setOffset(0); }} ariaLabel="بخش مالی" />
    {query.isPending && <p role="status">در حال دریافت اطلاعات…</p>}
    {query.isError && <p role="alert">دریافت اطلاعات ناموفق بود. <Button variant="text" onClick={() => void query.refetch()}>تلاش مجدد</Button></p>}
    {query.isSuccess && !query.data.length && <p>رکوردی در این صفحه وجود ندارد.</p>}
    <div className="grid gap-3">
      {query.data?.map(row => <article key={row.id} className="grid gap-3 rounded-xl border border-border-soft bg-white p-4">
        <div className="flex flex-wrap gap-4">
          <strong>شناسه {row.id}</strong>
          <span>{row.verification_status ?? row.status}</span>
          {row.simulated && <span>آزمایشی</span>}
          {!!row.kind && <span>{row.kind}</span>}
          {row.amount_toman !== undefined && <span>{formatToman(row.amount_toman)}</span>}
          {!!(row.owner_id ?? row.employer_id) && <span>مالک {row.owner_id ?? row.employer_id} {row.side ?? ""}</span>}
          {row.created_at && <span>{formatJalaliDate(row.created_at)}</span>}
          {row.reference && <span>{row.reference}</span>}
          {row.holder_name && <span>{row.holder_name}</span>}
          {(row.masked_number || row.masked_destination) && <span dir="ltr">{row.masked_number ?? row.masked_destination}</span>}
        </div>
        {typeof row.id === "number" && <div className="flex flex-wrap gap-2">
          {tab === "withdrawals" && row.simulated && ["requested", "processing"].includes(row.status ?? "") &&
            <Button size="sm" disabled={mutation.isPending} onClick={() => { mutation.reset(); setDecision({ kind: "withdrawal", id: Number(row.id), status: "completed" }); }}>تکمیل برداشت آزمایشی</Button>}
          {tab === "destinations" && (["verified", "rejected"] as const).filter(status => status !== row.verification_status).map(status =>
            <Button key={status} size="sm" variant="secondary" disabled={mutation.isPending}
              onClick={() => { mutation.reset(); setDecision({ kind: "destination", id: Number(row.id), status }); }}>{decisionLabels[status]}</Button>)}
        </div>}
      </article>)}
    </div>
    <div className="flex gap-2">
      <Button variant="secondary" disabled={offset === 0 || query.isFetching} onClick={() => setOffset(offset - 20)}>صفحه قبل</Button>
      <Button variant="secondary" disabled={query.data?.length !== 20 || query.isFetching} onClick={() => setOffset(offset + 20)}>صفحه بعد</Button>
    </div>
    <form className="grid gap-3 rounded-xl border border-border-soft p-4" onSubmit={event => {
      event.preventDefault();
      if (mutation.isPending) return;
      const fields = new FormData(event.currentTarget);
      const id = Number(fields.get("contract"));
      const reason = String(fields.get("reason")).trim();
      if (Number.isSafeInteger(id) && id > 0 && reason && window.confirm(`تسویهٔ جزئی قرارداد ${id} ثبت شود؟`)) {
        setNotice("");
        mutation.mutate({ action: { kind: "settlement", id }, reason });
      }
    }}>
      <h2 className="font-bold">تسویهٔ جزئی قرارداد کاری پس از مهلت تحویل</h2>
      <Input name="contract" type="number" label="شناسه قرارداد" min={1} required disabled={mutation.isPending} />
      <Input name="reason" label="دلیل تسویه" maxLength={500} required disabled={mutation.isPending} />
      {!decision && mutation.isError && <p role="alert">عملیات مالی ناموفق بود. وضعیت قرارداد و پاسخ سامانه را بررسی کنید.</p>}
      <Button type="submit" disabled={mutation.isPending}>ثبت تسویهٔ جزئی</Button>
    </form>
    {decision && <Dialog isOpen title={decisionLabels[decision.status]} isDismissible={!mutation.isPending} onClose={() => { mutation.reset(); setDecision(null); }}>
      <form className="grid gap-3" onSubmit={event => {
        event.preventDefault();
        if (mutation.isPending) return;
        const fields = new FormData(event.currentTarget);
        setNotice("");
        mutation.mutate({ action: decision, reason: String(fields.get("reason")).trim(), reference: String(fields.get("reference") ?? "").trim() || undefined });
      }}>
        <p>شناسه {decision.id}</p>
        {decision.kind === "destination" && <Input label="مرجع بررسی مالکیت حساب" name="reference" maxLength={255} required={decision.status === "verified"} disabled={mutation.isPending} />}
        <Input label="یادداشت بررسی" name="reason" maxLength={500} disabled={mutation.isPending} />
        {mutation.isError && <p role="alert">ثبت تصمیم ناموفق بود.</p>}
        <Button type="submit" loading={mutation.isPending}>ثبت تصمیم</Button>
      </form>
    </Dialog>}
  </AdminPageContainer>;
}
