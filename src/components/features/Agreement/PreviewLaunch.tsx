import { AgreementStudio } from "./AgreementStudio";
import type { Role, DraftSeed } from "./model";
import type { EmployerAgreement } from "@/types/Agreement/agreement";

// Isolated mock seeded with the existing agreement, not a mutation of server state.
export default function PreviewLaunch({role,agreement}:{role:Role;agreement:EmployerAgreement}) {
  const seed:DraftSeed={
    title:agreement.title, amount:agreement.amount, start:agreement.startDate,
    end:agreement.deliveryDate, deliverables:agreement.deliverables==="—"?"":agreement.deliverables,
    parentRequired:agreement.status==="awaiting_parent_approval"||agreement.requiresParentApproval!==false||(agreement.applicantAge>0&&agreement.applicantAge<18),
    payment:agreement.paymentMode==="end"?"end":undefined,
  };
  return <AgreementStudio role={role} draftId={"contract-"+agreement.id} seed={seed}/>;
}
