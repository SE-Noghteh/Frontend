import type { ServerPaymentMode } from "@/services/Employer/agreementWorkflowApi";

import type { EmployerAdKind, EmployerSkillLevel } from "./employer";

export interface CreateAdForm {
  kind: EmployerAdKind | "";

  title: string;
  category: string;
  skills: string[];
  skillLevels: Partial<Record<string, EmployerSkillLevel>>;
  attachments: File[];
  description: string;
  deliverables: string;
  deliveryFormat: string;

  deadline: string;
  startDate: string;
  deliveryDate: string;
  budget: string;
  collaborationMode: string;
  ageRange: string;

  internshipDuration: string;
  weeklyHours: string;
  responsibilities: string;
  issuesCertificate: boolean;
  hasAllowance: boolean;
  internshipPaymentMode?: ServerPaymentMode;
  releaseMode?: "end" | "milestones";
  internshipReleaseMode?: "end" | "stages";
  internshipCapacity?: string;
  onsiteAddress?: string;
  supervisorName?: string;
  supervisorPhone?: string;
  attendanceDays?: string;
  attendanceHours?: string;
  learningProgram?: string;


  acceptedTerms: boolean;
}

export type CreateAdErrors = Partial<
  Record<keyof CreateAdForm, string>
>;

export type CreateAdStep = 1 | 2 | 3 | 4 | 5 | 6;

export const INITIAL_CREATE_AD_FORM: CreateAdForm = {
  kind: "",

  title: "",
  category: "",
  skills: [],
  skillLevels: {},
  attachments: [],
  description: "",
  deliverables: "",
  deliveryFormat: "",

  deadline: "",
  startDate: "",
  deliveryDate: "",
  budget: "",
  collaborationMode: "دورکاری",
  ageRange: "",

  internshipDuration: "",
  weeklyHours: "",
  responsibilities: "",
  issuesCertificate: false,
  hasAllowance: false,
  internshipPaymentMode: "end",
  releaseMode: "milestones",
  internshipReleaseMode: "end",
  internshipCapacity: "1",
  onsiteAddress: "", supervisorName: "", supervisorPhone: "",
  attendanceDays: "", attendanceHours: "", learningProgram: "",


  acceptedTerms: false,
};
