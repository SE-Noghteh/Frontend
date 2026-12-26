import type { ReactNode } from "react";

interface AdminPageContainerProps {
  children: ReactNode;
}

export function AdminPageContainer({
  children,
}: AdminPageContainerProps) {
  return (
    <main className="min-h-screen w-full bg-background-page px-3 py-3 sm:px-5 sm:py-4 lg:px-7 xl:px-9">
      <div className="mx-auto flex w-full max-w-[1360px] flex-col gap-3">
        {children}
      </div>
    </main>
  );
}