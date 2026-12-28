import { SectionCard } from "@/components/ui/SectionCard";

type ParentRequestType = "invitation" | "registered";

interface ParentStepsCardProps {
  status?: {
    invitation_code?: string;
    expires_at?: string;
    invitation_sms_sent?: boolean;
    parent_connected?: boolean;
    admin_approved?: boolean;
    admin_approved_parent?: boolean;
    connection_status?: string;
    signup_status?: string;
  } | null;
  requestType?: ParentRequestType | null;
}

type StepStatus = "completed" | "current" | "pending" | "expired";

interface Step {
  title: string;
  description: string;
  status: StepStatus;
}

export function ParentStepsCard({
  status,
  requestType,
}: ParentStepsCardProps) {
  const hasInvitation = Boolean(status?.invitation_code);

  const expiresAt = status?.expires_at
    ? Date.parse(status.expires_at)
    : NaN;

  const isExpired =
    hasInvitation &&
    (!Number.isFinite(expiresAt) || expiresAt <= Date.now());

  const parentConnected = status?.parent_connected === true;
  const adminApproved = status?.admin_approved_parent === true;

  const isRegisteredParent =
    requestType === "registered" ||
    (!hasInvitation && parentConnected);

  const hasStartedRequest =
    hasInvitation || requestType !== null || parentConnected;

  const instructionSteps = [
    {
      title: "ارسال پیامک دعوت",
      description:
        "بعد از ثبت اطلاعات والد، پیامک دعوت برای شماره موبایل او ارسال می‌شود.",
    },
    {
      title: "ساخت حساب والد",
      description:
        "والد با استفاده از کد دعوت، حساب کاربری خود را ایجاد می‌کند.",
    },
    {
      title: "تأیید درخواست‌ها",
      description:
        "والد وارد پنل خود می‌شود و درخواست‌های مربوط به شما را تأیید می‌کند.",
    },
  ];

  const steps: Step[] = isRegisteredParent
    ? [
        {
          title: "ارسال درخواست اتصال",
          description: "درخواست اتصال برای والد ارسال شده است.",
          status: "completed",
        },
        {
          title: "تأیید درخواست توسط والد",
          description: parentConnected
            ? "والد درخواست اتصال را تأیید کرده است."
            : "در انتظار ورود والد به حساب کاربری و تأیید درخواست.",
          status: parentConnected ? "completed" : "current",
        },
        {
          title: "تأیید نهایی توسط ادمین",
          description: adminApproved
            ? "اتصال والد توسط ادمین تأیید شده است."
            : parentConnected
              ? "در انتظار بررسی و تأیید نهایی."
              : "پس از تأیید درخواست توسط والد.",
          status: adminApproved
            ? "completed"
            : parentConnected
              ? "current"
              : "pending",
        },
      ]
    : [
        {
          title: "ارسال پیامک دعوت",
          description: !hasInvitation
            ? "در انتظار ثبت اطلاعات والد و ایجاد کد دعوت."
            : status?.invitation_sms_sent === true
              ? "پیامک دعوت با موفقیت برای والد ارسال شده است."
              : status?.invitation_sms_sent === false
                ? "کد دعوت ایجاد شده، اما ارسال پیامک ناموفق بوده است."
                : "کد دعوت ایجاد شده است.",
          status: hasInvitation ? "completed" : "current",
        },
        {
          title: "ساخت حساب والد",
          description: parentConnected
            ? "حساب والد ایجاد و به حساب شما متصل شده است."
            : isExpired
              ? "مهلت استفاده از کد دعوت به پایان رسیده است."
              : hasInvitation
                ? "در انتظار ثبت‌نام والد با کد دعوت."
                : "پس از ارسال دعوت‌نامه.",
          status: parentConnected
            ? "completed"
            : isExpired
              ? "expired"
              : hasInvitation
                ? "current"
                : "pending",
        },
        {
          title: "تأیید درخواست‌ها",
          description: adminApproved
            ? "تأیید نهایی والد انجام شده است."
            : parentConnected
              ? "در انتظار بررسی و تأیید نهایی."
              : "پس از ایجاد و اتصال حساب والد.",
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
        return "border-action-primary bg-action-primary text-white";

      case "current":
        return "border-action-primary bg-surface-card text-action-primary";

      case "expired":
        return "border-status-error bg-status-error text-white";

      default:
        return "border-border-soft bg-surface-card text-text-secondary";
    }
  };

  const getTitleClasses = (stepStatus: StepStatus) => {
    switch (stepStatus) {
      case "completed":
      case "current":
        return "font-semibold text-text-primary";

      case "expired":
        return "font-semibold text-status-error";

      default:
        return "font-medium text-text-secondary";
    }
  };

  const renderTimeline = (items: Step[]) => (
    <div className="flex flex-col">
      {items.map((step, index) => {
        const isLastStep = index === items.length - 1;

        return (
          <div
            key={step.title}
            className="grid grid-cols-[28px_minmax(0,1fr)] gap-x-3"
          >
            <div className="flex flex-col items-center">
              <span
                className={`relative z-10 grid size-7 shrink-0 place-items-center rounded-full border-2 text-xs font-bold ${getDotClasses(
                  step.status
                )}`}
              >
                {step.status === "completed" ? "✓" : index + 1}
              </span>

              {!isLastStep && (
                <span
                  className={`my-1 min-h-8 w-0.5 flex-1 ${
                    step.status === "completed"
                      ? "bg-action-primary"
                      : "bg-border-soft"
                  }`}
                />
              )}
            </div>

            <div className="pb-6">
              <p className={`pt-1 text-sm ${getTitleClasses(step.status)}`}>
                {step.title}
              </p>

              <p className="mt-1 text-xs leading-6 text-text-secondary">
                {step.description}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <SectionCard>
      <div className="mb-5 flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-info text-lg font-bold text-action-primary">
          {hasStartedRequest ? "✓" : "؟"}
        </span>

        <div>
          <h2 className="text-sm font-bold text-text-primary">
            {hasStartedRequest ? "مراحل درخواست" : "چطور کار می‌کند؟"}
          </h2>

          <p className="mt-1 text-xs text-text-secondary">
            {hasStartedRequest
              ? "وضعیت مراحل اتصال والد"
              : "مراحل اضافه کردن والد به حساب کاربری"}
          </p>
        </div>
      </div>

      {!hasStartedRequest ? (
        <div className="flex flex-col gap-1">
          {instructionSteps.map((step, index) => (
            <div
              key={step.title}
              className="grid grid-cols-[28px_minmax(0,1fr)] gap-x-3"
            >
              <div className="flex flex-col items-center">
                <span className="grid size-7 place-items-center rounded-full border border-border-soft bg-surface-card text-xs font-bold text-action-primary">
                  {index + 1}
                </span>

                {index !== instructionSteps.length - 1 && (
                  <span className="my-1 min-h-8 w-0.5 flex-1 bg-border-soft" />
                )}
              </div>

              <div className="pb-6">
                <p className="pt-1 text-sm font-semibold text-text-primary">
                  {step.title}
                </p>

                <p className="mt-1 text-xs leading-6 text-text-secondary">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <>
          {isExpired && (
            <div className="mb-4 rounded-lg bg-surface-card p-3">
              <p className="text-xs font-semibold text-status-error">
                کد دعوت منقضی شده است
              </p>
              <p className="mt-1 text-xs leading-6 text-text-secondary">
                برای ادامه فرایند باید دعوت جدیدی برای والد ارسال کنید.
              </p>
            </div>
          )}

          {renderTimeline(steps)}
        </>
      )}
    </SectionCard>
  );
}