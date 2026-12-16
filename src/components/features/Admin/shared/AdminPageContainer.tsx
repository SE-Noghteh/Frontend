import type { ReactNode } from "react";

interface AdminPageContainerProps {
  children: ReactNode;
}

export function AdminPageContainer({
  children,
}: AdminPageContainerProps) {
  return (
    <main className="min-h-screen w-full bg-background-page px-4 py-4 sm:px-6 sm:py-5 lg:px-8 xl:px-10">
      <div className="mx-auto flex w-full max-w-[1360px] flex-col gap-4">
        {children}
      </div>
    </main>
  );
}