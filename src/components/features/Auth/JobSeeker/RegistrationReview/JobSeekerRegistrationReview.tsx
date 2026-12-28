import { approvedDashboardTarget } from "@/utils/approvedDashboardTarget";
import { useState, useEffect } from "react";
import { RegistrationReviewStatusCard } from "./RegistrationReviewStatusCard";
import { RegistrationReviewCorrectionList } from "./RegistrationReviewCorrectionList";
import { RegistrationReviewActions } from "./RegistrationReviewActions";
import { RegistrationReviewEditForm } from "./RegistrationReviewEditForm";
import { useSignupReview, useParentApprovalRequest } from "@/hooks/JobSeeker/useRegistrationReview";
import { Toast } from "@/components/ui/Toast";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";

export function JobSeekerRegistrationReview() {
  const { data, isLoading, isError, refetch, isFetching } = useSignupReview();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const approvedTarget = approvedDashboardTarget("jobseeker", params.get("returnTo"));
  const [isEditing, setIsEditing] = useState(false); 
  
  const { data: parentData } = useParentApprovalRequest(Boolean(data && data.status !== "approved"));

  const [showCancelledToast, setShowCancelledToast] = useState(false);

  useEffect(() => {
    const status = data?.status;
    if (status === "cancelled") {
      const hasSeenCancelled = localStorage.getItem("hasSeenCancelledToast");
      if (!hasSeenCancelled) {
        setShowCancelledToast(true);
        localStorage.setItem("hasSeenCancelledToast", "true");
        const timer = setTimeout(() => setShowCancelledToast(false), 5000);
        return () => clearTimeout(timer);
      }
    }
  }, [data]);

  if (isLoading) return <div aria-busy="true" />;
  if (isError || !data) return <div className="text-center p-10 text-status-error" role="alert">خطا در دریافت اطلاعات. <button className="underline" onClick={()=>void refetch()}>تلاش دوباره</button></div>;

  if (data.status === "approved") return <Navigate to={approvedTarget} replace />;

  const status = data.status || "pending";
  const isErrorState = status === "needs_correction" || status === "rejected";

  if (isEditing) {
    return (
      <RegistrationReviewEditForm
        data={data}
        onCancel={() => setIsEditing(false)}
        onSuccess={() => setIsEditing(false)}
      />
    );
  }

  return (
    <>
      <div className="w-full flex flex-col gap-6 pb-12">
        <RegistrationReviewStatusCard data={data} parentApprovalData={parentData} />
        {isErrorState && <RegistrationReviewCorrectionList data={data} />}
        <RegistrationReviewActions status={status} onRefresh={() => void refetch()} refreshing={isFetching} onEdit={() => setIsEditing(true)} onApproved={() => navigate(approvedTarget, { replace: true })} />
      </div>
      {showCancelledToast && <Toast title="لغو شد" description="فرصت‌های اصلاح تمام شد." variantClass="bg-surface-error border-status-error text-status-error" onClose={() => setShowCancelledToast(false)} />}
    </>
  );
}
