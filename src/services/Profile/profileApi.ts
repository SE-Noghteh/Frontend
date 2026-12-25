import { checkSessionToken, expireSession, getEmployerLoginType, getRoleToken } from '@/services/api/session';

export type ProfileRole = 'seeker' | 'employer';
export type ProfileData = Record<string, unknown>;
export type Profile = { kind: 'seeker' | 'individual' | 'legal'; data: ProfileData; partial: boolean };

export async function fetchProfile(role: ProfileRole, token: string, signal: AbortSignal): Promise<Profile> {
  const sessionRole = role === 'seeker' ? 'jobseeker' : 'employer';
  if (!checkSessionToken(sessionRole, token)) throw new Error('نشست ورود منقضی شده است.');
  const type = getEmployerLoginType(token);
  const kinds: Profile['kind'][] = role === 'seeker' ? ['seeker'] : type ? [type] : ['individual', 'legal'];
  let unauthorized = 0;
  async function read(path: string) {
    return fetch(`/v1/${path}`, { headers: { Accept: 'application/json', Authorization: `Bearer ${token}` }, signal, cache: 'no-store', credentials: 'omit' });
  }
  for (const kind of kinds) {
    const base = kind === 'seeker' ? 'job-seekers' : `${kind}-employers`;
    const response = await read(`${base}/me`);
    if (!response.ok) {
      if (response.status === 401) unauthorized++;
      if ([401, 403, 404].includes(response.status)) continue;
      throw new Error('دریافت اطلاعات پروفایل ناموفق بود.');
    }
    const identity = (await response.json()).data as ProfileData | undefined;
    if (!identity || identity.id == null || (kind !== 'seeker' && identity.employer_type !== kind)) continue;
    const form = await read(`${base}/signup`);
    if (form.status === 401) { expireSession(sessionRole, token); throw new Error('نشست ورود منقضی شده است.'); }
    const saved = form.ok ? (await form.json()).data as ProfileData | undefined : undefined;
    if (getRoleToken(sessionRole) !== token) throw new Error('نشست کاربر تغییر کرده است.');
    return { kind, data: { ...saved, ...identity }, partial: !saved };
  }
  if (unauthorized === kinds.length) expireSession(sessionRole, token);
  throw new Error('اطلاعات پروفایل در دسترس نیست.');
}
