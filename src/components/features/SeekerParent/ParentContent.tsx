
import { useState } from "react";

import { ParentRegistrationForm } from "./ParentRegistrationForm";
import { ParentInvitationCode } from "./ParentInvitationCode";
import { ParentStepsCard } from "./ParentStepsCard";

import { SectionCard } from "@/components/ui/SectionCard";
import { Toast } from "@/components/ui/Toast";

import {
  useSignupReview,
  useParentApprovalRequest,
} from "@/hooks/JobSeeker/useRegistrationReview";
import { useJobSeekerMe } from "@/hooks/JobSeeker/useJobSeekerMe";

import { parentService } from "@/services/Auth/JobSeeker/parentInfoStepService";
import type { ParentInviteResponse } from "@/types/Auth/jobSeekerRegister";

type ParentRequestType = "invitation" | "registered";

interface ParentDetails {
  firstName: string;
  lastName: string;
  phone: string;
}

interface ApiError {
  response?: {
    data?: {
      message?: string;
      messages?: string[] | Record<string, string>;
    };
  };
}

const relationshipLabels: Record<string, string> = {
  mother: "مادر",
  father: "پدر",
  guardian: "سرپرست قانونی",
};

export function ParentContent() {
  const {
    data: identity,
    isLoading: isIdentityLoading,
    isError: isIdentityError,
  } = useJobSeekerMe();

  const {
    data: signupReview,
    isLoading: isSignupLoading,
    isError: isSignupError,
  } = useSignupReview();

  const [invitation, setInvitation] =
    useState<ParentInviteResponse | null>(null);

  const [requestType, setRequestType] =
    useState<ParentRequestType | null>(null);

  const [parentDetails, setParentDetails] =
    useState<ParentDetails | null>(null);

  const [isResending, setIsResending] = useState(false);
  const [toast, setToast] = useState("");

  const shouldFetchParentApproval =
    !isIdentityLoading &&
    !isIdentityError &&
    identity?.parent_approval_required === true;

  const {
    data: parentApprovalRequest,
    isLoading: isParentApprovalLoading,
    isError: isParentApprovalError,
    refetch: refetchParentApproval,
  } = useParentApprovalRequest(shouldFetchParentApproval);

  const getApiErrorMessage = (error: unknown) => {
    const apiError = error as ApiError;
    const messages = apiError.response?.data?.messages;

    const firstMessage = Array.isArray(messages)
      ? messages[0]
      : messages && typeof messages === "object"
        ? Object.values(messages)[0]
        : undefined;

    return (
      apiError.response?.data?.message ||
      firstMessage ||
      "ارسال دعوت مجدد با خطا مواجه شد."
    );
  };

  const handleResendInvitation = async () => {
    if (!parentDetails || isResending) return;

    try {
      setIsResending(true);
      setToast("");

      const response = await parentService.inviteParent({
        first_name: parentDetails.firstName,
        last_name: parentDetails.lastName,
        phone: parentDetails.phone,
      });

      setInvitation(response);
      setRequestType("invitation");

      setToast(
        response.invitation_sms_sent
          ? "دعوت‌نامه جدید با موفقیت ارسال شد."
          : "دعوت‌نامه جدید ایجاد شد، اما ارسال پیامک ناموفق بود."
      );
    } catch (error: unknown) {
      setToast(getApiErrorMessage(error));
    } finally {
      setIsResending(false);
    }
  };

  if (isIdentityLoading || isSignupLoading) {
    return (
      <SectionCard>
        <div className="py-10 text-center text-sm text-text-secondary">
          در حال دریافت اطلاعات کاربری...
        </div>
      </SectionCard>
    );
  }

  if (isIdentityError || !identity) {
    return (
      <SectionCard>
        <div className="py-10 text-center text-sm text-status-error">
          دریافت اطلاعات کاربری با خطا مواجه شد. لطفاً صفحه را دوباره
          بارگذاری کنید.
        </div>
      </SectionCard>
    );
  }

  if (isSignupError || !signupReview?.data) {
    return (
      <SectionCard>
        <div className="py-10 text-center text-sm text-status-error">
          دریافت اطلاعات ثبت‌نام با خطا مواجه شد. لطفاً صفحه را دوباره
          بارگذاری کنید.
        </div>
      </SectionCard>
    );
  }

  if (identity.parent_approval_required === undefined) {
    return (
      <SectionCard title="وضعیت والد">
        <p className="py-4 text-sm leading-7 text-text-secondary">
          وضعیت نیاز به تأیید والد از سرور دریافت نشد. لطفاً صفحه را
          دوباره بارگذاری کنید.
        </p>
      </SectionCard>
    );
  }

  if (identity.parent_approval_required === false) {
    return (
      <div dir="rtl">
        <SectionCard title="وضعیت والد">
          <div className="flex items-start gap-3 rounded-xl bg-surface-info p-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-card text-action-primary">
              ✓
            </span>

            <div>
              <h2 className="text-sm font-bold text-text-primary">
                نیازی به تأیید والد ندارید
              </h2>
              <p className="mt-1 text-sm leading-7 text-text-secondary">
                با توجه به وضعیت حساب کاربری شما، برای ارسال درخواست‌ها
                نیازی به ثبت اطلاعات والد یا دریافت تأییدیه والد نیست.
              </p>
            </div>
          </div>
        </SectionCard>
      </div>
    );
  }

  if (isParentApprovalLoading) {
    return (
      <SectionCard>
        <div className="py-10 text-center text-sm text-text-secondary">
          در حال بررسی وضعیت والد...
        </div>
      </SectionCard>
    );
  }

  if (isParentApprovalError) {
    return (
      <SectionCard title="وضعیت والد">
        <div className="flex flex-col items-center gap-4 py-8 text-center">
          <p className="text-sm leading-7 text-status-error">
            دریافت وضعیت درخواست والد با خطا مواجه شد.
          </p>

          <button
            type="button"
            onClick={() => refetchParentApproval()}
            className="rounded-lg bg-action-primary px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
          >
            تلاش مجدد
          </button>
        </div>
      </SectionCard>
    );
  }

  const currentStatus = invitation ?? parentApprovalRequest ?? null;

  const parentConnected = currentStatus?.parent_connected === true;

  const adminApproved =
    currentStatus?.admin_approved_parent === true;

  const hasInvitation = Boolean(currentStatus?.invitation_code);

  const invitationExpiration = currentStatus?.expires_at
    ? new Date(currentStatus.expires_at)
    : null;

  const isValidExpirationDate =
    invitationExpiration !== null &&
    !Number.isNaN(invitationExpiration.getTime());

  const isInvitationExpired =
    hasInvitation &&
    (!isValidExpirationDate ||
      invitationExpiration.getTime() <= Date.now());

  const isRegisteredParent =
    requestType === "registered" ||
    (!hasInvitation && parentConnected);

  const hasActiveInvitation =
    hasInvitation && !isInvitationExpired;

  const resolvedRequestType: ParentRequestType | null =
    isRegisteredParent
      ? "registered"
      : hasActiveInvitation
        ? "invitation"
        : requestType;

  const relationship = identity.parent_relationship
    ? relationshipLabels[identity.parent_relationship] ??
      identity.parent_relationship
    : null;

  return (
    <div
      className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12"
      dir="rtl"
    >
      <main className="min-w-0 lg:col-span-8">
        <SectionCard title="والد">
          {parentConnected ? (
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-soft bg-surface-card p-4">
                <div className="flex items-center gap-3">
                  <div className="grid size-12 shrink-0 place-items-center rounded-full bg-surface-info text-lg font-bold text-action-primary">
                    و
                  </div>

                  <div>
                    <h2 className="text-sm font-bold text-text-primary">
                      والد متصل‌شده
                    </h2>
                    <p className="mt-1 text-xs text-text-secondary">
                      {relationship
                        ? `نسبت: ${relationship}`
                        : "ارتباط والد با حساب شما ثبت شده است"}
                    </p>
                  </div>
                </div>

                <span className="rounded-full bg-surface-info px-3 py-1.5 text-xs font-semibold text-action-primary">
                  متصل‌شده
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-border-soft p-4">
                  <p className="text-xs text-text-secondary">
                    وضعیت اتصال والد
                  </p>
                  <p className="mt-2 text-sm font-semibold text-status-success">
                    تأییدشده
                  </p>
                </div>

                <div className="rounded-lg border border-border-soft p-4">
                  <p className="text-xs text-text-secondary">
                    تأیید نهایی
                  </p>
                  <p
                    className={`mt-2 text-sm font-semibold ${
                      adminApproved
                        ? "text-status-success"
                        : "text-text-secondary"
                    }`}
                  >
                    {adminApproved
                      ? "توسط ادمین تأیید شده"
                      : "در انتظار بررسی"}
                  </p>
                </div>
              </div>

              <div className="rounded-lg bg-surface-info p-4">
                <p className="text-sm leading-7 text-text-secondary">
                  {adminApproved
                    ? "والد شما متصل شده و تأیید نهایی حساب والد نیز انجام شده است."
                    : "والد شما متصل شده است. تأیید نهایی اطلاعات والد هنوز در انتظار بررسی است."}
                </p>
              </div>
            </div>
          ) : isRegisteredParent ? (
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-3 rounded-xl border border-border-soft p-4">
                <div className="grid size-12 shrink-0 place-items-center rounded-full bg-surface-info text-lg text-action-primary">
                  …
                </div>

                <div className="min-w-0 flex-1">
                  <h2 className="text-sm font-bold text-text-primary">
                    درخواست اتصال والد
                  </h2>
                  <p className="mt-1 text-xs leading-6 text-text-secondary">
                    درخواست اتصال ارسال شده و منتظر تأیید والد است.
                  </p>
                </div>

                <span className="shrink-0 rounded-full bg-surface-info px-3 py-1.5 text-xs font-medium text-text-secondary">
                  در انتظار
                </span>
              </div>

              <p className="rounded-lg bg-surface-info p-4 text-sm leading-7 text-text-secondary">
                والد باید وارد حساب کاربری خود شود و درخواست اتصال را
                تأیید کند. پس از تأیید، وضعیت درخواست در همین بخش به‌روزرسانی می‌شود.
              </p>
            </div>
          ) : hasActiveInvitation ? (
            <ParentInvitationCode
              response={currentStatus as ParentInviteResponse}
              firstName={parentDetails?.firstName}
              lastName={parentDetails?.lastName}
              phone={parentDetails?.phone}
              onResend={
                parentDetails ? handleResendInvitation : undefined
              }
              isResending={isResending}
            />
          ) : (
            <div className="flex flex-col gap-4">
              {isInvitationExpired && (
                <div className="rounded-xl border border-status-error/20 bg-surface-card p-4">
                  <div className="flex items-center gap-2">
                    <span className="grid size-8 place-items-center rounded-full bg-status-error/10 text-status-error">
                      !
                    </span>
                    <h2 className="text-sm font-bold text-status-error">
                      دعوت والد منقضی شده است
                    </h2>
                  </div>

                  <p className="mt-2 text-sm leading-7 text-text-secondary">
                    مهلت استفاده از کد دعوت قبلی به پایان رسیده است.
                    برای ایجاد دعوت جدید، اطلاعات والد را دوباره وارد کنید.
                    کد قبلی دیگر قابل استفاده نیست.
                  </p>
                </div>
              )}

              <div>
                <h2 className="text-base font-bold text-text-primary">
                  {isInvitationExpired
                    ? "ارسال مجدد دعوت والد"
                    : "افزودن والد"}
                </h2>

                <p className="mt-2 text-sm leading-7 text-text-secondary">
                  برای ارسال درخواست به آگهی‌ها باید یک والد یا سرپرست
                  قانونی داشته باشید. پس از ثبت اطلاعات، دعوت‌نامه برای
                  والد ارسال می‌شود.
                </p>
              </div>

              <ParentRegistrationForm
                userPhone={signupReview.data.phone}
                onSuccess={(response, type, details) => {
                  setInvitation(response);
                  setRequestType(type);
                  setParentDetails(details);
                }}
              />
            </div>
          )}
        </SectionCard>
      </main>

      <aside className="min-w-0 lg:col-span-4">
        <ParentStepsCard
          status={currentStatus}
          requestType={resolvedRequestType}
        />
      </aside>

      <Toast
        message={toast}
        onClose={() => setToast("")}
      />
    </div>
  );
}
