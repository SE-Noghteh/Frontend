import type { ProfileData } from '@/services/Profile/profileApi';
import { legalEntityLabels, representativePositionLabels } from '@/components/features/Auth/Employer/employerSelectOptions';
export type Field = { label: string; value: string; wide?: boolean; startRow?: boolean };
export const text = (value: unknown): string => typeof value === 'string' ? value : typeof value === 'number' ? String(value) : '';
const list = (v: unknown) => Array.isArray(v) ? v.map(text).filter(Boolean).join('، ') : text(v);
const yesNo = (v: unknown) => v === true || v === 'true' ? 'بله' : v === false || v === 'false' ? 'خیر' : '';
const gender = (v: unknown) => v === 'female' ? 'زن' : v === 'male' ? 'مرد' : '';
const join = (...v: unknown[]) => v.map(text).filter(Boolean).join(' · ');
const birth = (d: ProfileData) => text(d.birth_date) || (d.birth_year && d.birth_month && d.birth_day ? [d.birth_year,d.birth_month,d.birth_day].map(text).join('/') : '');
export function isMinor(d: ProfileData): boolean {
  if (typeof d.is_minor === 'boolean') return d.is_minor;
  if (typeof d.age === 'number' && Number.isInteger(d.age) && d.age >= 0 && d.age <= 130) return d.age < 18;
  const normalized = birth(d).replace(/[۰-۹]/g, c => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c))).replace(/[٠-٩]/g, c => String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)));
  const match = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})(?:T.*)?$/.exec(normalized);
  if (match) {
    const [,ys,ms,ds] = match;
    const [year, month, day] = [Number(ys), Number(ms), Number(ds)];
    const persian = year >= 1300 && year < 1500;
    const gregorian = year >= 1900 && year < 2200;
    const date = new Date(Date.UTC(year, month - 1, day));
    const valid = month >= 1 && month <= 12 && day >= 1 && day <= (persian && month <= 6 ? 31 : persian ? 30 : 31) &&
      (persian || (gregorian && date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day));
    if (valid) {
      const now = new Intl.DateTimeFormat(persian ? 'en-US-u-ca-persian' : 'en-US-u-ca-gregory', { year:'numeric', month:'numeric', day:'numeric', timeZone:'Asia/Tehran' }).formatToParts(new Date());
      const n = (key: string) => Number(now.find(p => p.type === key)?.value);
      const age = n('year') - year - Number(n('month') < month || (n('month') === month && n('day') < day));
      if (age >= 0 && age <= 130) return age < 18;
    }
  }
  return d.parent_approval_required === true;
}
export function fields(kind: 'seeker' | 'individual' | 'legal', d: ProfileData) {
  const f = (label: string, value: unknown, wide = false): Field => ({label,value:text(value),wide});
  const minor = kind === 'seeker' && isMinor(d);
  const personal = kind === 'legal' ? [f('نام شرکت یا سازمان',d.company_name),f('نوع','حقوقی'),f('نوع شخصیت حقوقی',legalEntityLabels[text(d.legal_entity_type)]),f('شناسه ملی',d.company_national_id),f('شماره ثبت',d.registration_number),f('کد اقتصادی',d.economic_code),f('نام نماینده',d.representative_first_name),f('نام خانوادگی نماینده',d.representative_last_name),f('سمت نماینده',representativePositionLabels[text(d.representative_position)]),f('کد ملی نماینده',d.representative_national_code),f('جنسیت نماینده',gender(d.representative_gender)),f('حوزه‌های فعالیت',list(d.activities),true),f('پرونده مالیاتی',yesNo(d.has_tax_file)),f('نیاز به مجوز فعالیت',yesNo(d.requires_activity_license))] : [f('نام',d.first_name),f('نام خانوادگی',d.last_name),f('کد ملی',d.national_code),f('تاریخ تولد',birth(d)),f('جنسیت',gender(d.gender)),...(kind === 'seeker' ? [{ ...f('علاقه‌مندی‌ها', list(d.interests)), startRow: true }] : []),...(kind === 'individual' ? [f('نام پدر',d.father_name)] : []),...(kind === 'individual' ? [f('نوع','حقیقی'),f('نام نمایشی یا برند',d.business_name),f('حوزه فعالیت',d.business_activity)] : [])];
  const contact = [f('شماره موبایل',d.phone),f('استان و شهر',join(d.province,d.city)),...(minor ? [f('والد',join([text(d.parent_first_name),text(d.parent_last_name)].filter(Boolean).join(' '), ({father:'پدر',mother:'مادر',guardian:'سرپرست'} as Record<string,string>)[text(d.parent_relationship)] || text(d.parent_relationship))),f('شماره موبایل والد',d.parent_phone)] : []),...(kind !== 'seeker' ? [f('ایمیل',d.email),f('وب‌سایت',d.website)] : []),f(kind === 'legal' ? 'نشانی قانونی شرکت' : 'نشانی محل سکونت',d.address,true),f('کد پستی',d.postal_code)];
  const statuses: Record<string, string> = { approved: 'تأییدشده', pending: 'در انتظار بررسی', needs_correction: 'نیازمند اصلاح', rejected: 'ردشده' };
  const status = text(kind === 'seeker' ? d.admin_approval_status || d.signup_status : d.review_status);
  personal.push(f('وضعیت بررسی هویت', Object.hasOwn(statuses, status) ? statuses[status] : status));
  if (minor) {
    contact.push(f('والد متصل است', yesNo(d.parent_connected)), f('تأیید والد توسط سامانه', yesNo(d.admin_approved_parent)));
  }
  return { personal, contact, minor };
}
