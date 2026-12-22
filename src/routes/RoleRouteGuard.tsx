import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import {
  getRoleToken,
  loginPaths,
  type SessionRole,
} from "@/services/api/session";

interface RoleRouteGuardProps {
  role: SessionRole;
  children: ReactNode;
  allowAnonymous?: boolean;
}

const ALL_ROLES: SessionRole[] = [
  "employer",
  "jobseeker",
  "parent",
  "admin",
];

export function RoleRouteGuard({
  role,
  children,
  allowAnonymous = false,
}: RoleRouteGuardProps) {
  const location = useLocation();

  const hasRequiredRole = Boolean(getRoleToken(role));

  const hasAnotherRole = ALL_ROLES.some(
    (candidate) =>
      candidate !== role && Boolean(getRoleToken(candidate)),
  );

  // The user has the required role.
  if (hasRequiredRole) {
    return <>{children}</>;
  }

  // An authenticated user with another role cannot access this route.
  if (hasAnotherRole) {
    return (
      <Navigate
        to="/error/403"
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  // Some routes support anonymous users with a tracking code.
  if (allowAnonymous) {
    return <>{children}</>;
  }

  // No authenticated session: redirect to the correct login page.
  return (
    <Navigate
      to={loginPaths[role]}
      replace
      state={{ from: location.pathname }}
    />
  );
}
