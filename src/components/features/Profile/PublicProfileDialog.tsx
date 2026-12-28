import { InitialAvatar } from "@/components/ui/InitialAvatar";
import { BadgeCheck, ShieldCheck } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { optionalText, textList } from '@/utils/optionalText';

export type Summary = { name?: string | null; avatarUrl?: string | null; businessName?: string; companyName?: string; employerType?: "individual" | "legal"; activities?: string[]; province?: string; city?: string; workAddress?: string; workPhone?: string; website?: string; verified?: boolean; age?: number; parentApproved?: boolean; motivation?: string; interests?: string[]; about?: string; skills?: string[]; collaborations?: number };
export function PublicProfileDialog({ role, viewerRole, summary, open, onClose }: { role: 'seeker' | 'employer'; viewerRole: 'seeker' | 'employer'; summary: Summary; open: boolean; onClose: () => void }) {
  const seeker = role === 'seeker';
  const tone = viewerRole === 'seeker' ? 'bg-peach-8 text-peach-2' : 'bg-green-8 text-green-2';
  const name = optionalText(summary.name);
  const about = optionalText(summary.about);
  const motivation = seeker ? optionalText(summary.motivation) : undefined;
  const interests = seeker ? textList(summary.interests) : [];
  const skills = textList(summary.skills);
  const collaborations = typeof summary.collaborations === 'number' && Number.isFinite(summary.collaborations)
    ? summary.collaborations
    : undefined;
  const age = typeof summary.age === 'number' && Number.isFinite(summary.age) ? summary.age : undefined;
  const employerDetails = [
    ['نوع کارفرما', summary.employerType === 'individual' ? 'حقیقی' : summary.employerType === 'legal' ? 'حقوقی' : undefined],
    ['نام برند', summary.businessName], ['نام شرکت', summary.companyName],
    ['حوزه فعالیت', textList(summary.activities).join('، ')],
    ['استان', summary.province], ['شهر', summary.city],
    ['نشانی محل کسب‌وکار', summary.workAddress], ['شماره تماس کاری', summary.workPhone], ['وب‌سایت', summary.website],
  ].filter(([, value]) => optionalText(value));
  return <Dialog isOpen={open} onClose={onClose} title={seeker ? 'معرفی کارجو' : 'معرفی کارفرما'}>
    <div dir="rtl" className="space-y-5">
      <div className={`flex items-center gap-4 rounded-3xl p-5 ${tone}`}>
        <InitialAvatar name={name} src={summary.avatarUrl} role={viewerRole} className="size-14 bg-white! text-xl" />
        <div className="min-w-0">{name && <h3 className="break-words font-bold">{name}</h3>}{seeker && age !== undefined && <p className="mt-1 text-label">{age.toLocaleString("fa-IR")} ساله</p>}{summary.verified === true && <p className="mt-1 flex items-center gap-1 text-caption"><BadgeCheck size={16}/> تأییدشده</p>}</div>
      </div>
      {seeker && age !== undefined && age < 18 && <div className="flex items-start gap-2 rounded-xl border border-border-soft p-3 text-caption"><ShieldCheck size={18} className="shrink-0"/><div><strong>کارجوی زیر ۱۸ سال</strong><p className="mt-1 text-text-secondary">{summary.parentApproved === true ? 'تأیید والد ثبت شده است.' : summary.parentApproved === false ? 'تأیید والد ثبت نشده است.' : 'وضعیت تأیید والد در دسترس نیست.'}</p></div></div>}
      {!seeker && employerDetails.length > 0 && <dl className="grid grid-cols-1 gap-3 rounded-2xl border border-border-soft p-4 sm:grid-cols-2">{employerDetails.map(([label,value]) => <div key={label} className="min-w-0"><dt className="text-caption text-text-secondary">{label}</dt><dd className="mt-1 break-words text-label font-medium">{value}</dd></div>)}</dl>}
      {about && <section><h4 className="mb-2 font-bold">{seeker ? 'درباره من' : 'درباره کسب‌وکار'}</h4><p className="whitespace-pre-wrap break-words text-label text-text-secondary">{about}</p></section>}
      {motivation && <section><h4 className="mb-2 font-bold">انگیزه و اهداف</h4><p className="whitespace-pre-wrap break-words text-label text-text-secondary">{motivation}</p></section>}
      {interests.length > 0 && <section><h4 className="mb-2 font-bold">علاقه‌مندی‌ها</h4><div className="flex flex-wrap gap-2">{interests.map(interest => <span key={interest} className={`rounded-full px-3 py-1 text-caption ${tone}`}>{interest}</span>)}</div></section>}
      {skills.length > 0 && <section><h4 className="mb-2 font-bold">مهارت‌های پروفایل</h4><div className="flex flex-wrap gap-2">{skills.map(skill => <span key={skill} className={`rounded-full px-3 py-1 text-caption ${tone}`}>{skill}</span>)}</div></section>}
      {collaborations !== undefined && <p className="text-label">همکاری‌های تکمیل‌شده: {collaborations.toLocaleString('fa-IR')}</p>}
      {!about && !motivation && !interests.length && !skills.length && collaborations === undefined && (seeker || employerDetails.length === 0) && <p className="text-caption text-text-secondary">اطلاعات معرفی بیشتری در دسترس نیست.</p>}
    </div>
  </Dialog>;
}
