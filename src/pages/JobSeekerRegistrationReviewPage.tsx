import { Navigate } from "react-router-dom";
import { getRoleToken, loginDestination } from "@/services/api/session";
import { SharedAuthLayout } from "@/components/features/Auth/Shared/SharedAuthLayout";
import { JobSeekerRegistrationReview } from "@/components/features/Auth/JobSeeker/RegistrationReview/JobSeekerRegistrationReview";

export function JobSeekerRegistrationReviewPage() {
  if (!getRoleToken("jobseeker")) return <Navigate to={loginDestination("jobseeker")} replace />;
  return (
    <SharedAuthLayout role="jobseeker" hideTabs>
      <div className="w-full">
        <JobSeekerRegistrationReview />
      </div>
    </SharedAuthLayout>
  );
}
