import { useRef, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { passportKey, usePassportQuery } from "@/hooks/useSeekerPassport";
import { opportunityKeys } from "@/queryKeys/opportunityKeys";
import { getRoleToken } from "@/services/api/session";
import { seekerApiError } from "@/services/Seeker/seekerCollaborationApi";
import { getPassportSkillCatalog, MAX_DECLARED_SKILLS, replaceDeclaredProfileSkills } from "@/services/Seeker/seekerPassportApi";
import { matchesSearch } from "@/utils/matchesSearch";
import { DataState, fa } from "./PassportSections";

export function DeclaredSkillsDialog({ initial, onClose }: { initial: string[]; onClose: () => void }) {
  const [selected, setSelected] = useState(() => [...new Set(initial)]);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const saving = useRef(false);
  const [token] = useState(() => getRoleToken("jobseeker"));
  const client = useQueryClient();
  const catalog = usePassportQuery("catalog", getPassportSkillCatalog);
  // Preserve existing profile entries even if the catalog no longer includes them.
  const options = [...new Set([...initial, ...(catalog.data ?? [])])].filter(skill => matchesSearch(skill, search));
  function toggle(skill: string) {
    if (saving.current) return;
    setSelected(previous => previous.includes(skill) ? previous.filter(s => s !== skill) : previous.length < MAX_DECLARED_SKILLS ? [...previous, skill] : previous);
    setError("");
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (saving.current || selected.length > MAX_DECLARED_SKILLS || !catalog.isSuccess) return;
    if (!token || getRoleToken("jobseeker") !== token) { setError("نشست کاربری تغییر کرده است؛ دوباره وارد حساب شوید."); return; }
    saving.current = true; setBusy(true); setError("");
    const key = [...passportKey(token), "declared-skills"];
    try {
      await client.cancelQueries({ queryKey: key, exact: true });
      if (getRoleToken("jobseeker") !== token) throw new Error("نشست کاربری تغییر کرده است.");
      await replaceDeclaredProfileSkills(selected);
      if (getRoleToken("jobseeker") !== token) return;
      client.setQueryData(key, [...selected]);
      void client.invalidateQueries({ queryKey: key, exact: true });
      void client.invalidateQueries({ queryKey: opportunityKeys.all });
      onClose();
    } catch (err) { setError(seekerApiError(err)); }
    finally { saving.current = false; setBusy(false); }
  }
  return <Dialog isOpen title="ویرایش مهارت‌های خوداظهاری" onClose={onClose} isDismissible={!busy} className="[scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
    <form dir="rtl" onSubmit={save} className="space-y-4">
      <p className="text-caption leading-6 text-text-secondary">مهارت‌های پروفایل خود را از فهرست انتخاب کنید. این تغییرات مهارت‌های تأییدشده حاصل از همکاری را تغییر نمی‌دهند.</p>
      <div className="flex items-center justify-between gap-2"><span className="text-caption text-text-secondary">{fa(selected.length,0)} از {fa(MAX_DECLARED_SKILLS,0)} مهارت</span><Button color="peach" variant="text" size="sm" disabled={busy||!selected.length} onClick={()=>setSelected([])}>حذف همه</Button></div>
      {selected.length>0&&<div className="flex flex-wrap gap-2">{selected.map(skill=><button key={skill} type="button" disabled={busy} onClick={()=>toggle(skill)} aria-label={`حذف ${skill}`} className="inline-flex items-center gap-1.5 rounded-lg bg-brand-peach-soft px-2.5 py-1.5 text-caption text-text-primary disabled:opacity-50"><span>{skill}</span><X size={13}/></button>)}</div>}
      <label className="relative block"><span className="sr-only">جست‌وجوی مهارت‌ها</span><Search size={17} className="pointer-events-none absolute right-3 top-3 text-text-secondary"/><input value={search} onChange={e=>setSearch(e.target.value)} disabled={busy} placeholder="جست‌وجوی مهارت‌ها" className="w-full rounded-lg border border-border-soft py-2.5 pe-3 ps-10 text-label outline-none focus:border-peach-3"/></label>
      <DataState query={catalog}><div className="max-h-56 overflow-y-auto rounded-xl border border-border-soft p-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{options.length?options.map(skill=>{const checked=selected.includes(skill);return <label key={skill} className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-label ${checked?"bg-brand-peach-soft":"hover:bg-background-page"}`}><input type="checkbox" checked={checked} disabled={busy||(!checked&&selected.length>=MAX_DECLARED_SKILLS)} onChange={()=>toggle(skill)} className="size-4 accent-[var(--color-peach-3)]"/><span className="min-w-0 break-words">{skill}</span></label>;}):<p className="p-3 text-caption text-text-secondary">مهارتی پیدا نشد.</p>}</div></DataState>
      {error&&<p role="alert" className="text-label text-error">{error}</p>}
      <div className="flex flex-wrap gap-2"><Button color="peach" type="submit" loading={busy} disabled={busy||!catalog.isSuccess||selected.length>MAX_DECLARED_SKILLS}>ذخیره تغییرات</Button><Button variant="secondary" disabled={busy} onClick={onClose}>انصراف</Button></div>
    </form>
  </Dialog>;
}
