import { DeliveryPlanSummary } from "@/components/features/Agreement/DeliveryPlanSummary";
import { CircleCheck } from "lucide-react";

import { SectionCard } from "@/components/ui/SectionCard";

interface AdSkillsCardProps {
  skills: string[];
  deliverables?: string;
  deliveryFormat?: string;
  internship?: boolean;
}



export function AdSkillsCard({ skills, deliverables, deliveryFormat, internship }: AdSkillsCardProps) {

  return (
    <>
    <SectionCard title="مهارت‌ها" icon={<CircleCheck size={15} aria-hidden="true" />}>
      {skills.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {skills.map((skill) => (
            <li
              key={skill}
              className="rounded-lg bg-ocean-8 px-3 py-1.5 text-caption font-medium text-ocean-3"
            >
              {skill}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-caption text-text-secondary">مهارتی برای این آگهی ثبت نشده است.</p>
      )}

    </SectionCard>
    <SectionCard title="خروجی‌های مورد انتظار"><DeliveryPlanSummary value={deliverables} format={deliveryFormat} internship={internship}/></SectionCard>
    </>
  );
}
