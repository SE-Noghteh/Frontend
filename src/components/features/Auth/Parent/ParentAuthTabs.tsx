import { SharedAuthTabs, type AuthTab } from "../Shared/SharedAuthTabs";

export function ParentAuthTabs({ active }: { active: AuthTab }) {
  return <SharedAuthTabs active={active} role="parent" />;
}
