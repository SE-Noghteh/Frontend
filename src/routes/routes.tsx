import RealInternshipsPage from "@/features/internship/RealInternshipsPage";
import RealWalletPage from "@/pages/RealWalletPage";
import AccountTicketsPage from "@/pages/AccountTicketsPage";
import RealWorkStudio from "@/components/features/Agreement/RealWorkStudio";
import InternshipPage from "@/features/internship/InternshipPage";
import AgreementsPage from "@/pages/AgreementsPage";
import { AgreementStudio } from "@/components/features/Agreement/AgreementStudio";
import ProfileContent from "@/components/features/Profile/ProfileContent";
import { Navigate, createBrowserRouter } from "react-router-dom";

import { JobSeekerLoginPage } from "@/pages/JobSeekerLoginPage";
import { JobSeekerForgotPasswordPage } from "@/pages/JobSeekerForgotPasswordPage";
import { JobSeekerResetPasswordPage } from "@/pages/JobSeekerResetPasswordPage";
import { JobSeekerRegistrationReviewPage } from "@/pages/JobSeekerRegistrationReviewPage";

import { EmployerLoginPage } from "@/pages/EmployerLoginPage";
import { EmployerForgotPasswordPage } from "@/pages/EmployerForgotPasswordPage";
import { EmployerStatusPage } from "@/pages/EmployerStatusPage";
import { EmployerEditPage } from "@/pages/EmployerEditPage";
import { RoleSelectionPage } from "@/pages/RoleSelectionPage";

import PublicLayout from "@/layouts/PublicLayout";
import SeekerDashboardLayout from "@/layouts/SeekerDashboardLayout";
import EmployerDashboardLayout from "@/layouts/EmployerDashboardLayout";

import AboutPage from "@/pages/AboutPage";
import ComponentsTestPage from "@/pages/ComponentsTestPage";
import FaqPage from "@/pages/FaqPage";
import LandingPage from "@/pages/LandingPage";
import OpportunitySearchPage from "@/pages/OpportunitySearchPage";
import SupportPage from "@/pages/SupportPage";

import ParentCaseEditPage from "@/pages/ParentCaseEditPage";
import ParentCasePage from "@/pages/ParentCasePage";
import ParentDashboardPage from "@/pages/ParentDashboardPage";
import ParentForgotPasswordPage from "@/pages/ParentForgotPasswordPage";
import ParentLoginPage from "@/pages/ParentLoginPage";
import ParentSignupPage from "@/pages/ParentSignupPage";
import ParentTermsPage from "@/pages/ParentTermsPage";

import SeekerAdDetailPage from "@/pages/SeekerAdDetailPage";
import SeekerHomePage from "@/pages/SeekerHomePage";
import EmployerHomePage from "@/pages/EmployerHomePage";
import SeekerAdsPage from "@/pages/SeekerAdsPage";
import SeekerCollabDetailPage from "@/pages/SeekerCollabDetailPage";
import SeekerCollabsPage from "@/pages/SeekerCollabsPage";
import SeekerOpportunityDetailPage from "@/pages/SeekerOpportunityDetailPage";
import SeekerRequestDetailPage from "@/pages/SeekerRequestDetailPage";
import SeekerRequestsPage from "@/pages/SeekerRequestsPage";
import SeekerPassportPage from "@/pages/SeekerPassportPage";

import EmployerAdsPage from "@/pages/EmployerAdsPage";
import EmployerCreateAdPage from "@/pages/EmployerCreateAdPage";
import EmployerAdPublishedPage from "@/pages/EmployerAdPublishedPage";
import EmployerAdDetailPage from "@/pages/EmployerAdDetailPage";
import EmployerEditAdPage from "@/pages/EmployerEditAdPage";
import EmployerCollaborationPreviewPage from "@/pages/EmployerCollaborationPreviewPage";
import EmployerCollabsPage from "@/pages/EmployerCollabsPage";
import EmployerChatPage from "@/pages/EmployerChatPage";
import DashboardCalendarPage from "@/pages/DashboardCalendarPage";


import { UnauthorizedPage } from "@/pages/UnauthorizedPage";
import { ForbiddenPage } from "@/pages/ForbiddenPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { InternalServerErrorPage } from "@/pages/InternalServerErrorPage";
import { BadGatewayPage } from "@/pages/BadGatewayPage";
import { ServiceUnavailablePage } from "@/pages/ServiceUnavailablePage";

import { AdminLoginPage } from "@/pages/AdminLoginPage";
import { AdminDashboardPage } from "@/pages/Admin/AdminDashboardPage";
import { AdminJobSeekersPage } from "@/pages/Admin/AdminJobSeekersPage";
import { AdminParentsPage } from "@/pages/Admin/AdminParentsPage";
import { AdminEmployersPage } from "@/pages/Admin/AdminEmployersPage";
import { AdminJobSeekerDetailPage } from "@/pages/Admin/AdminJobSeekerDetailPage";
import { AdminParentDetailPage } from "@/pages/Admin/AdminParentDetailPage";
import { AdminEmployerDetailPage } from "@/pages/Admin/AdminEmployerDetailPage";
import { AdminLayout } from "@/components/features/Admin/layout/AdminLayout";

export const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      { path: "/", element: <LandingPage /> },
      { path: "/search", element: <OpportunitySearchPage /> },
      { path: "/faq", element: <FaqPage /> },
      { path: "/support", element: <SupportPage /> },
      { path: "/about", element: <AboutPage /> },
    ],
  },
  { path: "/parent", element: <Navigate to="/parent/dashboard" replace /> },
  { path: "/parent/login", element: <ParentLoginPage /> },
  { path: "/parent/signup", element: <ParentSignupPage /> },
  { path: "/parent/terms", element: <ParentTermsPage /> },
  { path: "/parent/forgot-password", element: <ParentForgotPasswordPage /> },
  { path: "/parent/dashboard", element: <ParentDashboardPage /> },
  { path: "/parent/work-agreements/:id", element: <RealWorkStudio role="parent" phase="agreements" /> },
  { path: "/parent/case", element: <ParentCasePage /> },
  { path: "/parent/case/edit", element: <ParentCaseEditPage /> },
  { path: "/parentlogin", element: <Navigate to="/parent/login" replace /> },
  { path: "/login", element: <RoleSelectionPage mode="login" /> },
  { path: "/signup", element: <RoleSelectionPage mode="signup" /> },
  { path: "/jobseekerlogin", element: <JobSeekerLoginPage /> },
  { path: "/jobseekerlogin/forgot-password", element: <JobSeekerForgotPasswordPage /> },
  { path: "/jobseekerlogin/reset-password", element: <JobSeekerResetPasswordPage /> },
  { path: "/employerlogin", element: <EmployerLoginPage /> },
  { path: "/employer/forgot-password", element: <EmployerForgotPasswordPage /> },
  { path: "/employer/status", element: <EmployerStatusPage /> },
  { path: "/employer/edit-info", element: <EmployerEditPage /> },
  { path: "/jobseekerlogin/review", element: <JobSeekerRegistrationReviewPage /> },
  { path: "/adminlogin", element: <AdminLoginPage /> },
  {
    path: "/seeker",
    element: <SeekerDashboardLayout />,
    errorElement: <InternalServerErrorPage routeError />,
    children: [
      { index: true, element: <SeekerHomePage /> },
      { path: "profile", element: <ProfileContent key="seeker" role="seeker" /> },
      { path: "ads", element: <SeekerAdsPage /> },
      { path: "ads/:adId", element: <SeekerAdDetailPage /> },
      { path: "opportunities/:opportunityId", element: <SeekerOpportunityDetailPage /> },
      { path: "requests", element: <SeekerRequestsPage /> },
      { path: "passport", element: <SeekerPassportPage /> },
      { path: "wallet", element: <RealWalletPage role="seeker"/> },
      { path: "tickets", element: <AccountTicketsPage role="seeker"/> },
      { path: "calendar", element: <DashboardCalendarPage key="seeker" role="seeker" /> },
      { path: "collabs", element: <SeekerCollabsPage /> },
      { path: "agreements", element: <AgreementsPage role="seeker" /> },
      { path: "agreements/internship/:courseId/:enrollmentId", element: <InternshipPage key="seeker-internship-agreement" role="seeker" agreementMode /> },
      { path: "internships", element: <RealInternshipsPage key="seeker-internships" role="seeker" /> },
      { path: "internships/:courseId", element: <RealInternshipsPage key="seeker-internships" role="seeker" /> },
      { path: "internships/:courseId/:enrollmentId", element: <RealInternshipsPage key="seeker-internships" role="seeker" /> },
      { path: "agreements/studio-demo", element: <AgreementStudio key="seeker-agreement" role="seeker" /> },
      { path: "collabs/studio-demo", element: <AgreementStudio key="seeker-collab" role="seeker" collaboration /> },
      { path: "agreements/work/:id", element: <RealWorkStudio role="seeker" phase="agreements" /> },
      { path: "collabs/work/:id", element: <RealWorkStudio role="seeker" phase="collaborations" /> },
      { path: "agreements/:collabId", element: <SeekerCollabDetailPage agreementRoute /> },
      { path: "collabs/:collabId", element: <SeekerCollabDetailPage /> },
      { path: "requests/:requestId", element: <SeekerRequestDetailPage /> },
    ],
  },
  {
    path: "/employer",
    element: <EmployerDashboardLayout />,
    children: [
      { index: true, element: <EmployerHomePage /> },
      { path: "profile", element: <ProfileContent key="employer" role="employer" /> },
      { path: "ads", element: <EmployerAdsPage /> },
      { path: "ads/create", element: <EmployerCreateAdPage /> },
      { path: "wallet", element: <RealWalletPage role="employer"/> },
      { path: "tickets", element: <AccountTicketsPage role="employer"/> },
      { path: "collabs", element: <EmployerCollabsPage /> },
      { path: "agreements", element: <AgreementsPage role="employer" /> },
      { path: "agreements/internship/:courseId/:enrollmentId", element: <InternshipPage key="employer-internship-agreement" role="employer" agreementMode /> },
      { path: "internships", element: <RealInternshipsPage key="employer-internships" role="employer" /> },
      { path: "internships/:courseId", element: <RealInternshipsPage key="employer-internships" role="employer" /> },
      { path: "internships/:courseId/:enrollmentId", element: <RealInternshipsPage key="employer-internships" role="employer" /> },
      { path: "agreements/studio-demo", element: <AgreementStudio key="employer-agreement" role="employer" /> },
      { path: "collabs/studio-demo", element: <AgreementStudio key="employer-collab" role="employer" collaboration /> },
      { path: "agreements/work/:id", element: <RealWorkStudio role="employer" phase="agreements" /> },
      { path: "collabs/work/:id", element: <RealWorkStudio role="employer" phase="collaborations" /> },
      { path: "agreements/:adId", element: <EmployerCollaborationPreviewPage agreementRoute /> },
      { path: "chat", element: <EmployerChatPage /> },
      { path: "calendar", element: <DashboardCalendarPage key="employer" role="employer" /> },
      { path: "ads/:adId/published", element: <EmployerAdPublishedPage /> },
      { path: "ads/:adId", element: <EmployerAdDetailPage /> },
      { path: "ads/:adId/edit", element: <EmployerEditAdPage /> },
      { path: "ads/:adId/collaboration", element: <EmployerCollaborationPreviewPage /> },
    ],
  },
  
  { path: "/error/401", element: <UnauthorizedPage /> },
  { path: "/error/403", element: <ForbiddenPage /> },
  { path: "/error/404", element: <NotFoundPage /> },
  { path: "/error/500", element: <InternalServerErrorPage /> },
  { path: "/error/502", element: <BadGatewayPage /> },
  { path: "/error/503", element: <ServiceUnavailablePage /> },
  { path: "*", element: <NotFoundPage /> },
  { path: "/components-test", element: <ComponentsTestPage /> },
  
  {
    path: "/admin",
    element: <AdminLayout />,
    children: [
      { index: true, element: <AdminDashboardPage /> },
      { path: "job-seekers", element: <AdminJobSeekersPage /> },
      { path: "job-seekers/:id", element: <AdminJobSeekerDetailPage /> },
      { path: "parents", element: <AdminParentsPage /> },
      { path: "parents/:id", element: <AdminParentDetailPage /> },
      { path: "employers", element: <AdminEmployersPage /> },
      { path: "employers/:id", element: <AdminEmployerDetailPage /> },
    ],
  },
]);
