import { acknowledgeApproval, hasAcknowledgedApproval } from "@/utils/approvalAcknowledgement";
import { safeReturnTo } from "@/services/api/session";
import { useState, useEffect } from "react";
import { RegistrationReviewStatusCard } from "./RegistrationReviewStatusCard";
import { RegistrationReviewCorrectionList } from "./RegistrationReviewCorrectionList";
import { RegistrationReviewActions } from "./RegistrationReviewActions";
import { RegistrationReviewEditForm } from "./RegistrationReviewEditForm";
import { useSignupReview, useParentApprovalRequest } from "@/hooks/JobSeeker/useRegistrationReview";
import { Toast } from "@/components/ui/Toast";
import { useNavigate, useSearchParams } from "react-router-dom";

export function JobSeekerRegistrationReview() {
  const { data, isLoading, isError } = useSignupReview();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const returnTo = safeReturnTo("jobseeker", params.get("returnTo"));
  const approvedTarget = returnTo?.startsWith("/seeker") ? returnTo : "/seeker";
  const [isEditing, setIsEditing] = useState(false); 
  
  const { data: parentData } = useParentApprovalRequest(true);

  const [showApprovedToast, setShowApprovedToast] = useState(false);
  const [showCancelledToast, setShowCancelledToast] = useState(false);

  useEffect(() => {
    const status = data?.status;
    if (status === "approved") {
      const hasSeenApproval = hasAcknowledgedApproval("jobseeker", data?.data.id);
      if (hasSeenApproval) {
        navigate(approvedTarget, { replace: true });
      } else {
        setShowApprovedToast(true);
        const timer = setTimeout(() => setShowApprovedToast(false), 5000);
        return () => clearTimeout(timer);
      }
    } else if (status === "cancelled") {
      const hasSeenCancelled = localStorage.getItem("hasSeenCancelledToast");
      if (!hasSeenCancelled) {
        setShowCancelledToast(true);
        localStorage.setItem("hasSeenCancelledToast", "true");
        const timer = setTimeout(() => setShowCancelledToast(false), 5000);
        return () => clearTimeout(timer);
      }
    }
  }, [data, navigate, approvedTarget]);

  if (isLoading) return <div className="text-center p-10">در حال دریافت وضعیت...</div>;
  if (isError || !data) return <div className="text-center p-10 text-status-error">خطا در دریافت اطلاعات.</div>;

  const status = data.status || "pending";
  const isErrorState = status === "needs_correction" || status === "rejected";

  if (isEditing) {
    return <RegistrationReviewEditForm data={data} onCancel={() => setIsEditing(false)} />;
  }

  return (
    <>
      <div className="w-full flex flex-col gap-6 pb-12">
        <RegistrationReviewStatusCard data={data} parentApprovalData={parentData} />
        {isErrorState && <RegistrationReviewCorrectionList data={data} />}
        <RegistrationReviewActions status={status} onEdit={() => setIsEditing(true)} onApproved={() => { acknowledgeApproval("jobseeker", data.data.id); navigate(approvedTarget, { replace: true }); }} />
      </div>
      {showApprovedToast && <Toast title="تبریک!" description="پرونده تایید شد." variantClass="bg-surface-success border-status-success text-status-success" onClose={() => setShowApprovedToast(false)} />}
      {showCancelledToast && <Toast title="لغو شد" description="فرصت‌های اصلاح تمام شد." variantClass="bg-surface-error border-status-error text-status-error" onClose={() => setShowCancelledToast(false)} />}
    </>
  );
}