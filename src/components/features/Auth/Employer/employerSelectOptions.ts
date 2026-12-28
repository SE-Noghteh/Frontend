// Keep the backend values separate from the labels shown in the shared Dropdown.
export const legalEntityLabels: Record<string, string> = {
  limited_liability: "مسئولیت محدود",
  private_joint_stock: "سهامی خاص",
  public_joint_stock: "سهامی عام",
  cooperative: "تعاونی",
  institution: "مؤسسه",
  organization: "سازمان",
};
export const representativePositionLabels: Record<string, string> = {
  ceo: "مدیرعامل",
  authorized_signatory: "عضو هیئت‌مدیره / مدیر داخلی",
  attorney: "وکیل با وکالت‌نامه",
};
export function optionKey(labels: Record<string, string>, label: string): string | undefined {
  return Object.keys(labels).find(key => labels[key] === label);
}
