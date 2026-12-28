import { MessageCircle, UserRound } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SectionCard } from "@/components/ui/SectionCard";

interface CollaborationPartyCardProps { title: string; name: string; initial: string; meta: string; onChat?: () => void; }

/** A role-neutral participant card, shared by both sides of a collaboration. */
export function CollaborationPartyCard({ title, name, initial, meta, onChat }: CollaborationPartyCardProps) {
  return <SectionCard title={title} icon={<UserRound size={15} aria-hidden="true" />}>
    <div className="flex items-center gap-3"><span data-collaboration-party-avatar className="grid size-10 shrink-0 place-items-center rounded-full bg-ocean-8 font-bold text-ocean-3">{initial}</span><div><p className="text-body font-bold">{name}</p><p className="text-caption text-text-secondary">{meta}</p></div></div>
    {onChat ? <Button variant="secondary" size="sm" fullWidth className="mt-4" startIcon={<MessageCircle size={15} />} onClick={onChat}>گفت‌وگو</Button> : null}
  </SectionCard>;
}
