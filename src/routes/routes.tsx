
import AgreementsPage from "@/pages/AgreementsPage";
import { AgreementStudio } from "@/components/features/Agreement/AgreementStudio";
import ProfileContent from "@/components/features/Profile/ProfileContent";
import { Navigate, createBrowserRouter } from "react-router-dom";
import { RoleRouteGuard } from "@/routes/RoleRouteGuard";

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
import { TicketsPage, CreateTicketPage, TicketDetailPage } from "@/pages/TicketDashboardPage";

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
import ParentPage from "@/pages/JobSeeker/ParentPage";

import EmployerAdsPage from "@/pages/EmployerAdsPage";
import EmployerCreateAdPage from "@/pages/EmployerCreateAdPage";
import EmployerAdPublishedPage from "@/pages/EmployerAdPublishedPage";
import EmployerAdDetailPage from "@/pages/EmployerAdDetailPage";
import EmployerEditAdPage from "@/pages/EmployerEditAdPage";
import EmployerWalletPage from "@/pages/EmployerWalletPage";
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
import { AdminTicketsPage } from "@/pages/Admin/AdminTicketsPage";
import { AdminTicketDetailPage } from "@/pages/Admin/AdminTicketDetailPage";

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

  {
    path: "/parent/dashboard",
    element: (
      <RoleRouteGuard role="parent">
        <ParentDashboardPage />
      </RoleRouteGuard>
    ),
  },
  {
    path: "/parent/case",
    element: (
      <RoleRouteGuard role="parent" allowAnonymous>
        <ParentCasePage />
      </RoleRouteGuard>
    ),
  },
  {
    path: "/parent/case/edit",
    element: (
      <RoleRouteGuard role="parent">
        <ParentCaseEditPage />
      </RoleRouteGuard>
    ),
  },

  { path: "/parentlogin", element: <Navigate to="/parent/login" replace /> },
  { path: "/login", element: <RoleSelectionPage mode="login" /> },
  { path: "/signup", element: <RoleSelectionPage mode="signup" /> },

  { path: "/jobseekerlogin", element: <JobSeekerLoginPage /> },
  {
    path: "/jobseekerlogin/forgot-password",
    element: <JobSeekerForgotPasswordPage />,
  },
  {
    path: "/jobseekerlogin/reset-password",
    element: <JobSeekerResetPasswordPage />,
  },

  { path: "/employerlogin", element: <EmployerLoginPage /> },
  {
    path: "/employer/forgot-password",
    element: <EmployerForgotPasswordPage />,
  },

  {
    path: "/employer/status",
    element: (
      <RoleRouteGuard role="employer">
        <EmployerStatusPage />
      </RoleRouteGuard>
    ),
  },
  {
    path: "/employer/edit-info",
    element: (
      <RoleRouteGuard role="employer">
        <EmployerEditPage />
      </RoleRouteGuard>
    ),
  },

  {
    path: "/jobseekerlogin/review",
    element: (
      <RoleRouteGuard role="jobseeker">
        <JobSeekerRegistrationReviewPage />
      </RoleRouteGuard>
    ),
  },

  { path: "/adminlogin", element: <AdminLoginPage /> },

  {
    path: "/seeker",
    element: (
      <RoleRouteGuard role="jobseeker">
        <SeekerDashboardLayout />
      </RoleRouteGuard>
    ),
    errorElement: <InternalServerErrorPage routeError />,
    children: [
      { index: true, element: <SeekerHomePage /> },
      { path: "profile", element: <ProfileContent key="seeker" role="seeker" /> },
      { path: "ads", element: <SeekerAdsPage /> },
      { path: "ads/:adId", element: <SeekerAdDetailPage /> },
      {
        path: "opportunities/:opportunityId",
        element: <SeekerOpportunityDetailPage />,
      },
      { path: "requests", element: <SeekerRequestsPage /> },
      { path: "support", element: <TicketsPage role="seeker" /> },
      { path: "support/new", element: <CreateTicketPage role="seeker" /> },
      { path: "support/:ticketId", element: <TicketDetailPage role="seeker" /> },
      { path: "passport", element: <SeekerPassportPage /> },
      {
        path: "calendar",
        element: <DashboardCalendarPage key="seeker" role="seeker" />,
      },
      { path: "collabs", element: <SeekerCollabsPage /> },
      { path: "agreements", element: <AgreementsPage role="seeker" /> },
      { path: "agreements/studio-demo", element: <AgreementStudio key="seeker-agreement" role="seeker" /> },
      { path: "collabs/studio-demo", element: <AgreementStudio key="seeker-collab" role="seeker" collaboration /> },
      { path: "agreements/:collabId", element: <SeekerCollabDetailPage /> },
      { path: "collabs/:collabId", element: <SeekerCollabDetailPage /> },
      { path: "requests/:requestId", element: <SeekerRequestDetailPage /> },
      { path: "parent", element: <ParentPage /> },
    ],
  },

  {
    path: "/employer",
    element: (
      <RoleRouteGuard role="employer">
        <EmployerDashboardLayout />
      </RoleRouteGuard>
    ),
    children: [
      { index: true, element: <EmployerHomePage /> },
      { path: "profile", element: <ProfileContent key="employer" role="employer" /> },
      { path: "ads", element: <EmployerAdsPage /> },
      { path: "ads/create", element: <EmployerCreateAdPage /> },
      { path: "wallet", element: <EmployerWalletPage /> },
      { path: "support", element: <TicketsPage role="employer" /> },
      { path: "support/new", element: <CreateTicketPage role="employer" /> },
      { path: "support/:ticketId", element: <TicketDetailPage role="employer" /> },
      { path: "collabs", element: <EmployerCollabsPage /> },
      { path: "agreements", element: <AgreementsPage role="employer" /> },
      { path: "agreements/studio-demo", element: <AgreementStudio key="employer-agreement" role="employer" /> },
      { path: "collabs/studio-demo", element: <AgreementStudio key="employer-collab" role="employer" collaboration /> },
      { path: "agreements/:adId", element: <EmployerCollaborationPreviewPage /> },
      { path: "chat", element: <EmployerChatPage /> },
      {
        path: "calendar",
        element: <DashboardCalendarPage key="employer" role="employer" />,
      },
      { path: "ads/:adId/published", element: <EmployerAdPublishedPage /> },
      { path: "ads/:adId", element: <EmployerAdDetailPage /> },
      { path: "ads/:adId/edit", element: <EmployerEditAdPage /> },
      {
        path: "ads/:adId/collaboration",
        element: <EmployerCollaborationPreviewPage />,
      },
    ],
  },

  {
    path: "/admin",
    element: (
      <RoleRouteGuard role="admin">
        <AdminLayout />
      </RoleRouteGuard>
    ),
    children: [
      { index: true, element: <AdminDashboardPage /> },
      { path: "job-seekers", element: <AdminJobSeekersPage /> },
      { path: "job-seekers/:id", element: <AdminJobSeekerDetailPage /> },
      { path: "parents", element: <AdminParentsPage /> },
      { path: "parents/:id", element: <AdminParentDetailPage /> },
      { path: "employers", element: <AdminEmployersPage /> },
      { path: "employers/:id", element: <AdminEmployerDetailPage /> },
      { path: "tickets", element: <AdminTicketsPage /> },
      { path: "tickets/:id", element: <AdminTicketDetailPage />,
      },
    ],
  },

  { path: "/error/401", element: <UnauthorizedPage /> },
  { path: "/error/403", element: <ForbiddenPage /> },
  { path: "/error/404", element: <NotFoundPage /> },
  { path: "/error/500", element: <InternalServerErrorPage /> },
  { path: "/error/502", element: <BadGatewayPage /> },
  { path: "/error/503", element: <ServiceUnavailablePage /> },

  { path: "/components-test", element: <ComponentsTestPage /> },
  { path: "*", element: <NotFoundPage /> },
]);
