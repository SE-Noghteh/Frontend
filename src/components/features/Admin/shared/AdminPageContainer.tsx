import type { ReactNode } from "react";

interface AdminPageContainerProps {
  children: ReactNode;
}

export function AdminPageContainer({
  children,
}: AdminPageContainerProps) {
  return (
    <main className="min-h-screen w-full bg-background-page px-4 py-6 sm:px-6 sm:py-8 lg:px-10 xl:px-12">
      <div className="mx-auto flex w-full max-w-[1360px] flex-col gap-7">
        {children}
      </div>
    </main>
  );
}