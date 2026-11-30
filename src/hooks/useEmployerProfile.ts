import { useEffect, useState } from "react";
import { getEmployerAccessToken } from "@/services/Employer/postingApi";
import { readEmployerSession } from "@/services/Employer/workDraftApi";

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
  const session = readEmployerSession();

  const types: EmployerType[] =
    session?.token === token
      ? [session.type]
      : ["individual", "legal"];

  for (const type of types) {
    const response = await fetch(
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