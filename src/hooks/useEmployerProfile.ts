import { rememberMonitoringIdentity } from "@/monitoring/identity";
import { monitorFetch } from "@/monitoring/api";
import { checkSessionToken, expireSession, getEmployerLoginType } from "@/services/api/session";
import { useEffect, useState } from "react";
import { getEmployerAccessToken } from "@/services/Employer/postingApi";

type EmployerType = "individual" | "legal";

type Identity = {
  employer_type?: EmployerType;
  id?: number;
  first_name?: string;
  last_name?: string;
  company_name?: string;
  representative_first_name?: string;
  representative_last_name?: string;
};

type ProfileState = {
  token: string;
  name: string;
  loading: boolean;
};

const joinName = (...parts: (string | undefined)[]) =>
  parts
    .map(part =>
      typeof part === "string" ? part.trim() : ""
    )
    .filter(Boolean)
    .join(" ");

async function fetchName(
  token: string,
  signal: AbortSignal,
): Promise<string> {
  const employerType = getEmployerLoginType(token);
  const types: EmployerType[] = employerType ? [employerType] : ["individual", "legal"];

  if (!checkSessionToken("employer", token)) throw new Error("نشست ورود منقضی شده است.");
  let unauthorized = 0;
  for (const type of types) {
    const response = await monitorFetch(
      `/v1/${type}-employers/me`,
      {
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
        credentials: "omit",
        signal,
      },
    );

    if (!response.ok) {
      if (response.status === 401) unauthorized += 1;
      if ([401, 403, 404].includes(response.status)) {
        continue;
      }

      throw new Error(`HTTP ${response.status}`);
    }

    const payload = await response.json() as {
      data?: Identity;
    };

    const identity = payload?.data;

    if (
      !identity ||
      !Number.isSafeInteger(identity.id) ||
      Number(identity.id) < 1 ||
      identity.employer_type !== type
    ) {
      continue;
    }

    rememberMonitoringIdentity("employer", identity.id, token, type);
    const name =
      type === "legal"
        ? joinName(identity.company_name) ||
          joinName(
            identity.representative_first_name,
            identity.representative_last_name,
          )
        : joinName(
            identity.first_name,
            identity.last_name,
          );

    if (name) return name;
  }

  if (unauthorized === types.length) expireSession("employer", token);
  throw new Error("Employer profile unavailable");
}

export function useEmployerProfile(enabled: boolean) {
  const token = enabled
    ? getEmployerAccessToken()
    : null;

  const [profile, setProfile] =
    useState<ProfileState | null>(null);

  useEffect(() => {
    if (!token) return;

    const controller = new AbortController();

    const timer = window.setTimeout(
      () => controller.abort(),
      30000,
    );

    let active = true;

    setProfile({
      token,
      name: "",
      loading: true,
    });

    void fetchName(token, controller.signal)
      .then(name => {
        if (
          active &&
          getEmployerAccessToken() === token
        ) {
          setProfile({
            token,
            name,
            loading: false,
          });
        }
      })
      .catch(() => {
        if (
          active &&
          getEmployerAccessToken() === token
        ) {
          setProfile({
            token,
            name: "",
            loading: false,
          });
        }
      })
      .finally(() => window.clearTimeout(timer));

    return () => {
      active = false;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [token]);

  return {
    name:
      token && profile?.token === token
        ? profile.name
        : "",

    loading: Boolean(
      token &&
      (profile?.token !== token || profile.loading),
    ),
  };
}
