import type { ComponentProps, ReactNode } from "react";
import { AuthField } from "./AuthField";

type InputProps = ComponentProps<typeof AuthField> & { isRequired?: boolean };

export function Input({ isRequired, ...props }: InputProps) {
  return <AuthField {...props} requiredMark={isRequired} />;
}

export function PasswordInput({ children, isRequired, ...props }: InputProps & { children?: ReactNode }) {
  return (
    <div className="flex w-full flex-col gap-3">
      <AuthField {...props} requiredMark={isRequired} password dir={props.dir ?? "ltr"} />
      {children}
    </div>
  );
}
