import { Check, ClipboardList, PenLine, ShieldCheck } from "lucide-react";
import "./agreementStudio.css";
export function AgreementNegotiationStepper({
  stage, complete = false, cancelled = false, internship = false, parentStage,
}: {
  stage: 0 | 1;
  complete?: boolean;
  cancelled?: boolean;
  internship?: boolean;
  parentStage?: "required" | "waiting";
}) {
  const steps = [
    { title: internship ? "شرایط کارآموزی" : "شرایط و برنامه تحویل",
      sub: internship ? "بررسی و پذیرش توافق" : "بررسی، اصلاح و تأیید پیش‌نویس", icon: ClipboardList },
    parentStage === "waiting"
      ? { title: "تأیید والد", sub: "بررسی توافق توسط والد", icon: ShieldCheck }
      : { title: internship ? "تأیید نهایی توافق" : "قرارداد نهایی",
        sub: internship ? "تکمیل تأییدهای لازم" : parentStage === "required" ? "پذیرش طرفین و تأیید والد" : "مطالعه و امضای هر دو طرف",
        icon: PenLine },
  ];
  return <ol className="ag-stepper ag-agreement-stepper" aria-label="مراحل تنظیم قرارداد">
    {steps.map(({ title, sub, icon: Icon }, index) => {
      const done = complete || (index === 0 && stage === 1);
      const active = !cancelled && index === stage;
      return <li key={index} className={`ag-step ${done ? "done" : active ? "current" : ""}`} aria-current={active ? "step" : undefined}>
        <span className="ag-step-icon">{done ? <Check/> : <Icon/>}</span><b>{title}</b><small>{sub}</small>
      </li>;
    })}
  </ol>;
}
