
import axios from "axios";

import { attachSessionInterceptors } from "@/services/api/sessionInterceptors";
import { attachGlobalErrorInterceptor } from
  "@/services/api/errorInterceptors";

const DEFAULT_API_BASE_URL = "https://senoghteh.fpna.ir/v1";

const API_BASE_URL = import.meta.env.DEV
  ? "/api"
  : (
      import.meta.env.VITE_API_BASE_URL as string | undefined
    )?.replace(/\/+$/, "") ?? DEFAULT_API_BASE_URL;

export const adminApiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20_000,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

attachSessionInterceptors(adminApiClient, "admin");
attachGlobalErrorInterceptor(adminApiClient, {
  redirectOnError: false,
});