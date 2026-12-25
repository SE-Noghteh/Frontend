
import {
  ACCOUNT_ROLE_STYLES,
  type AccountRole,
} from "@/constants/roles";

interface InitialAvatarProps {
  name: string;
  role?: AccountRole;
  className?: string;
}

export function InitialAvatar({
  name,
  role = "employer",
  className = "size-9 text-label",
}: InitialAvatarProps) {
  const style = ACCOUNT_ROLE_STYLES[role];

  return (
    <span
      className={`grid shrink-0 place-items-center rounded-full font-bold ${style.solid} ${className}`}
    >
      {name[0]}
    </span>
  );
}
