import { useState } from "react";
import { ACCOUNT_ROLE_STYLES } from "@/constants/roles";
import type { AccountRole } from "@/constants/roles";
import { optionalText } from "@/utils/optionalText";

interface InitialAvatarProps {
  name?: string | null;
  src?: string | null;
  role?: AccountRole;
  className?: string;
}

export function InitialAvatar({
  name,
  src,
  role = "employer",
  className = "size-9 text-label",
}: InitialAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const style = ACCOUNT_ROLE_STYLES[role];

  return (
    <span
      className={`grid overflow-hidden shrink-0 place-items-center rounded-full font-bold ${style.solid} ${className}`}
    >
      {src && src !== failedSrc ? <img src={src} alt="" className="size-full object-cover" onError={() => setFailedSrc(src)} /> : optionalText(name)?.charAt(0) || "؟"}
    </span>
  );
}