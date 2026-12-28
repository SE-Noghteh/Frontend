
export type UserRole =
  | "employer"
  | "jobseeker"
  | "parent"
  | "admin";

export interface User {
  id: string;
  fullName: string;
  email: string;
  role?: Exclude<UserRole, "admin">;
}

// Admin API only returns username.
// Admin does not have the regular User profile structure.
export interface AdminUser {
  username: string;
  role: "admin";
}

export type AuthenticatedUser = User | AdminUser;

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  avatarUrl?: string;
}
