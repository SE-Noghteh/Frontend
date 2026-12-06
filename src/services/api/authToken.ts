import { getRoleToken } from "./session";

/** Legacy seeker client helper; never scan other roles or unrelated storage. */
export function getAccessToken(): string | null { return getRoleToken("jobseeker"); }
