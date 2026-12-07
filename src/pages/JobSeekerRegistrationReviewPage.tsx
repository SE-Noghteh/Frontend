import { Navigate } from "react-router-dom";
import { getRoleToken, loginDestination } from "@/services/api/session";
import { AuthLayout } from "@/components/features/Auth/AuthLayout";
import { JobSeekerRegistrationReview } from "@/components/features/Auth/JobSeeker/RegistrationReview/JobSeekerRegistrationReview";

export function JobSeekerRegistrationReviewPage() {
  if (!getRoleToken("jobseeker")) return <Navigate to={loginDestination("jobseeker")} replace />;
  return (
    <AuthLayout>
      <div className="w-full">
        <JobSeekerRegistrationReview />
      </div>
    </AuthLayout>
  );
}