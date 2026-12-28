
import axios from "axios";
import { attachSessionInterceptors } from "@/services/api/sessionInterceptors";
import { attachGlobalErrorInterceptor } from "@/services/api/errorInterceptors";

const BASE_URL = "/v1";

export const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

attachSessionInterceptors(apiClient, "jobseeker");
attachGlobalErrorInterceptor(apiClient);
