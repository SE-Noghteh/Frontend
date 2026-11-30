export type UserRole = "employer" | "jobseeker" | "parent";

export interface User {
  id: string;
  fullName: string;
  email: string;
  role?: UserRole;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  avatarUrl?: string;
}