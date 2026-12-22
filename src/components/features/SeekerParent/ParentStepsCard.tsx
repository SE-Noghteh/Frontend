
import { SectionCard } from "@/components/ui/SectionCard";

interface ParentStepsCardProps {
  status?: {
    invitation_code?: string;
    expires_at?: string;
    parent_connected?: boolean;
    admin_approved_parent?: boolean;
  } | null;
}

type StepStatus = "completed" | "current" | "pending" | "expired";

export function ParentStepsCard({ status }: ParentStepsCardProps) {
  const hasInvitation = Boolean(status?.invitation_code);

  const expiresAt = status?.expires_at
    ? Date.parse(status.expires_at)
    : NaN;

  const isExpired =
    hasInvitation &&
    Number.isFinite(expiresAt) &&
    expiresAt <= Date.now();

  const parentConnected = Boolean(status?.parent_connected);
  const adminApproved = Boolean(status?.admin_approved_parent);

  const steps: {
    title: string;
    description: string;
    status: StepStatus;
  }[] = [
    {
      title: "پیامک دعوت",
      description: hasInvitation ? "کد دعوت ایجاد شد" : "در انتظار ایجاد کد",
      status: hasInvitation ? "completed" : "current",
    },
    {
      title: "ساخت حساب والد",
      description: isExpired
        ? "کد دعوت منقضی شده است"
        : parentConnected
          ? "حساب والد متصل شد"
          : hasInvitation
            ? "منتظر والد"
            : "با کد دعوت",
      status: parentConnected
        ? "completed"
        : isExpired
          ? "expired"
          : hasInvitation
            ? "current"
            : "pending",
    },
    {
      title: "تأیید ثبت‌نام توسط ادمین",
      description: adminApproved
        ? "ثبت‌نام والد تأیید شد"
        : parentConnected
          ? "در انتظار تأیید ادمین"
          : "پس از ساخت حساب والد",
      status: adminApproved
        ? "completed"
        : parentConnected
          ? "current"
          : "pending",
    },
  ];

  const getDotClasses = (stepStatus: StepStatus) => {
    switch (stepStatus) {
      case "completed":
        return "border-action-primary bg-action-primary";

      case "current":
        return "border-peach-4 bg-peach-5";

      case "expired":
        return "border-status-error bg-status-error";

      default:
        return "border-disabled-surface bg-disabled-surface";
    }
  };

  const getTitleClasses = (stepStatus: StepStatus) => {
    switch (stepStatus) {
      case "completed":
        return "font-bold text-text-primary";

      case "current":
        return "font-bold text-text-primary";

      case "expired":
        return "font-bold text-status-error";

      default:
        return "font-normal text-text-secondary";
    }
  };

  return (
    <SectionCard>
      <div className="mb-5 flex items-center gap-2">
        <span className="grid size-9 place-items-center rounded-xl bg-surface-info text-text-primary">
          ⚑
        </span>

        <h2 className="text-body font-bold text-text-primary">
          مراحل
        </h2>
      </div>

      <div className="flex flex-col">
        {steps.map((step, index) => {
          const isLastStep = index === steps.length - 1;
          const connectorCompleted = step.status === "completed";

          return (
            <div
              key={step.title}
              className="grid min-h-[76px] grid-cols-[16px_minmax(0,1fr)] gap-x-3"
            >
              <div className="flex flex-col items-center">
                <span
                  className={`relative z-10 size-4 shrink-0 rounded-full border-2 ${getDotClasses(
                    step.status
                  )}`}
                />

                {!isLastStep && (
                  <span
                    className={`mt-1 w-0.5 flex-1 ${
                      connectorCompleted
                        ? "bg-action-primary"
                        : "bg-border-soft"
                    }`}
                  />
                )}
              </div>

              <div className="flex flex-col gap-1 pb-6">
                <p className={`text-sm ${getTitleClasses(step.status)}`}>
                  {step.title}
                </p>

                <p className="text-caption leading-6 text-text-secondary">
                  {step.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </SectionCard>
  );
}
