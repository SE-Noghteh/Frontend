import type { ReactNode } from "react";

export function AuthHeading({ children, description }: { children: ReactNode; description?: ReactNode }) {
  return (
    <div>
      <h1 className="auth-heading text-page-title font-bold text-text-primary">{children}</h1>
      {description && <p className="mt-1 text-label leading-7 text-text-secondary">{description}</p>}
    </div>
  );
}
