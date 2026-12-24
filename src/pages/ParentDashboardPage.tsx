import { loginDestination } from "@/services/api/session";


import {
  RefreshCw,
} from "lucide-react";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Navigate, useNavigate, useLocation } from "react-router-dom";

import { AuthNotice } from "@/components/features/Auth/Parent/AuthNotice";
import { ParentWorkspace } from "@/components/features/ParentDashboard/ParentWorkspace";


import { Button } from "@/components/ui/Button";
import { ToastViewport } from "@/components/ui/ToastViewport";

import { useParentProfile } from "@/hooks/useParentProfile";

import { logoutParent } from "@/services/Auth/Parent/parentAuthService";
import { getParentAccessToken } from "@/services/Auth/Parent/parentToken";

import { useParentAuthStore } from "@/store/auth/useParentAuthStore";

export default function ParentDashboardPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const {
    data: parent,
    isPending,
    isFetching,
    isError,
    isFetchedAfterMount,
    refetch,
  } = useParentProfile({ freshOnMount: true });

  const setParent = useParentAuthStore(
    state => state.setParent
  );

  const clearSession = useParentAuthStore(
    state => state.clearSession
  );

  const [isLoggingOut, setIsLoggingOut] =
    useState(false);

  useEffect(() => {
    if (parent && isFetchedAfterMount && !isError) {
      setParent(parent);
    }
  }, [parent, setParent, isFetchedAfterMount, isError]);

  const handleLogout = async () => {
    if (isLoggingOut) return;

    setIsLoggingOut(true);

    try {
      await logoutParent();
    } catch {
      // Clear local session even if server logout fails.
    } finally {
      clearSession();
      queryClient.removeQueries({queryKey:["parent-dashboard"]});
      queryClient.removeQueries({queryKey:["parent"]});

      navigate("/parent/login", {
        replace: true,
      });

      setIsLoggingOut(false);
    }
  };

  // Authentication check
  if (!getParentAccessToken()) {
    return <Navigate to={loginDestination("parent").includes("?") ? loginDestination("parent") : loginDestination("parent")+"?"+new URLSearchParams({returnTo:location.pathname+location.search+location.hash})} replace />;
  }

  if (isPending || (!isFetchedAfterMount && isFetching)) {
    return (
      <div dir="rtl" role="status" aria-busy="true" className="min-h-svh bg-background-page px-5 py-12">
        <div className="mx-auto max-w-3xl rounded-2xl border border-border-decorative bg-white p-6">
          <p className="text-label text-text-secondary">در حال بررسی مجوز ورود به داشبورد والد...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (isError) {
    return (
      <div
        dir="rtl"
        className="min-h-svh bg-background-page px-5 py-12"
      >
        <div className="mx-auto max-w-3xl space-y-4 rounded-2xl border border-border-decorative bg-white p-6">

          <AuthNotice tone="warning">
            بررسی وضعیت حساب انجام نشد.
            جزئیات خطای سرور به‌صورت اعلان نمایش داده شده است؛
            دوباره تلاش کن.
          </AuthNotice>

          <Button
            type="button"
            variant="secondary"
            loading={isFetching}
            startIcon={
              <RefreshCw size={16} aria-hidden="true" />
            }
            onClick={() => void refetch()}
          >
            تلاش دوباره
          </Button>

        </div>

        <ToastViewport />
      </div>
    );
  }

  if (!parent) {
    return <Navigate to={loginDestination("parent")} replace />;
  }

  // Approval check
  if (
    (parent.admin_approval_status ?? "pending") !== "approved"
  ) {
    return <Navigate to="/parent/case" replace />;
  }

  return <ParentWorkspace key={parent.id} parent={parent} onLogout={handleLogout} isLoggingOut={isLoggingOut} />;
}
