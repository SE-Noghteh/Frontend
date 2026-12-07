import { AuthHeading } from "../../Shared/AuthHeading";
import { Button } from "@/components/ui/Button";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";

interface FinishStepProps {
  parentInvitationCode?: string;
  parentConnected?: boolean;
  registeredParentRequest?: boolean;
  isUnder18: boolean;
}

export function FinishStep({
  parentInvitationCode,
  parentConnected,
  registeredParentRequest,
  isUnder18,
}: FinishStepProps) {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const invitationCode = parentInvitationCode?.trim();

  const handleGoToLogin = () => {
    // Signup temporarily signs the seeker in to submit the parent invitation.
    // End that session so the next step is an explicit login.
    logout();
    navigate("/jobseekerlogin?mode=login", { replace: true });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="text-right mb-2">
        <p className="text-caption text-text-secondary mb-1">پایان ثبت‌نام</p>
        <AuthHeading>حساب ساخته شد؛ هویتت در حال بررسی است</AuthHeading>
        <p className="text-label text-text-secondary mt-2">
          برای پیگیری وضعیت بررسی و نتیجه ثبت‌نام، وارد حساب کاربری خود شو.
        </p>
      </div>

      {isUnder18 && !parentConnected && invitationCode && (
        <section className="w-full rounded-lg border border-border-decorative bg-surface-info p-5 text-right" aria-labelledby="parent-invitation-title">
          <h3 id="parent-invitation-title" className="text-label font-bold text-action-primary">کد دعوت والد</h3>
          <p className="mt-2 text-label text-text-secondary">
            این کد را در اختیار والد یا سرپرست خود قرار بده تا با آن ثبت‌نام و حساب خود را به حساب تو متصل کند.
          </p>
          <div className="mt-4 rounded-md border border-border-decorative bg-surface-card px-4 py-3 text-center">
            <span dir="ltr" className="select-all break-all text-xl font-bold tracking-widest text-action-primary" style={{ unicodeBidi: "isolate" }}>
              {invitationCode}
            </span>
          </div>
          <p className="mt-2 text-caption text-text-secondary">اعتبار کد دعوت از زمان صدور: ۷ روز</p>
        </section>
      )}

      <section className="w-full rounded-lg border border-border-decorative bg-surface-card p-5 text-right">
        <h3 className="mb-4 text-label font-bold text-text-primary">وضعیت ثبت‌نام</h3>
        <ul className="flex flex-col gap-3 text-label text-text-secondary">
          <li className="flex items-center gap-2">
            <svg className="w-4 h-4 shrink-0 text-status-success" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
            حساب ساخته شد
          </li>
          <li className="flex items-center gap-2">
            <svg className="w-4 h-4 shrink-0 text-status-success" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
            شماره همراه تأیید شد
          </li>
          <li className="flex items-center gap-2">
            <svg className="w-4 h-4 shrink-0 text-status-info" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3" /></svg>
            مدارک در صف بررسی
          </li>
          {isUnder18 && (
            <li className="flex items-start gap-2">
              <svg className={`mt-0.5 w-4 h-4 shrink-0 ${parentConnected ? "text-status-success" : "text-status-warning"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                {parentConnected ? <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /> : <><circle cx="12" cy="12" r="10" /><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3" /></>}
              </svg>
              <div className="flex flex-col gap-1">
                <span>{parentConnected ? "والد به حساب متصل است" : "در انتظار تأیید والد"}</span>
                {!parentConnected && registeredParentRequest && !invitationCode && (
                  <span className="text-caption">درخواست برای والد ثبت‌نام‌شده ارسال شده است. والد باید وارد حساب خود شود و درخواست را تأیید کند.</span>
                )}
                {!parentConnected && !registeredParentRequest && !invitationCode && (
                  <span className="text-caption">کد دعوت در دسترس نیست. برای مشاهده وضعیت دعوت، وارد حساب کاربری شو.</span>
                )}
              </div>
            </li>
          )}
        </ul>
      </section>

      <div className="mt-2 flex flex-col gap-2">
        <p className="text-label font-medium text-text-secondary text-right">برای پیگیری وضعیت پرونده، وارد حساب کاربری شو.</p>
        <Button type="button" variant="primary" fullWidth onClick={handleGoToLogin}>
          ورود به حساب کاربری
        </Button>
      </div>
    </div>
  );
}
