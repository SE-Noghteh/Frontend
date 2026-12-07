import { PasswordCriteria } from "@/components/ui/PasswordCriteria";

export function ParentPasswordCriteria({ password }: { password: string }) {
  return <PasswordCriteria password={password} enforceParentByteLimit />;
}
