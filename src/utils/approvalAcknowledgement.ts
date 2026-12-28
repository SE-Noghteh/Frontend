type ApprovalRole = "jobseeker" | "employer" | "parent";
const key = (role: ApprovalRole, id: string | number) => `zedlancer:approval-seen:${role}:${id}`;
export function hasAcknowledgedApproval(role: ApprovalRole, id?: string | number | null): boolean {
  if (id == null || id === "") return false;
  try { return localStorage.getItem(key(role, id)) === "1"; } catch { return false; }
}
export function acknowledgeApproval(role: ApprovalRole, id?: string | number | null): void {
  if (id == null || id === "") return;
  try { localStorage.setItem(key(role, id), "1"); } catch { /* Storage may be disabled. */ }
}
