import type { ComponentProps } from "react";
import { SharedAuthLayout } from "../Shared/SharedAuthLayout";

type Props = Omit<ComponentProps<typeof SharedAuthLayout>, "role" | "onTabChange">;

export function ParentAuthLayout(props: Props) {
  return <SharedAuthLayout {...props} role="parent" />;
}
