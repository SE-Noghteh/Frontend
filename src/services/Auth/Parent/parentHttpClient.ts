
import axios from "axios";

import { attachSessionInterceptors } from "@/services/api/sessionInterceptors";
import { attachGlobalErrorInterceptor } from "@/services/api/errorInterceptors";
import { useToastStore } from "@/store/ui/useToastStore";
import { getApiErrorMessage } from "@/utils/getApiErrorMessage";

const DEFAULT_API_BASE_URL = "https://senoghteh.fpna.ir/v1";

/**
 * During local development, send requests to the same-origin Vite proxy.
 * This keeps the browser request as POST and avoids the browser-generated
 * cross-origin OPTIONS preflight. Vite forwards the POST to the real API.
 *
 * In production, configure VITE_API_BASE_URL to the API origin/base path and
 * make sure the production reverse proxy handles /api/v1 -> API /v1, or enable
 * CORS on the API for the deployed frontend origin.
 */
const configuredApiBaseUrl = (
  import.meta.env.VITE_API_BASE_URL as string | undefined
)?.replace(/\/+$/, "");

const apiBaseUrl = import.meta.env.DEV
  ? "/api/v1"
  : configuredApiBaseUrl || DEFAULT_API_BASE_URL;

export const parentHttpClient = axios.create({
  baseURL: apiBaseUrl,
  timeout: 20_000,
  headers: {
    Accept: "application/json",
  },
});

attachSessionInterceptors(parentHttpClient, "parent");
attachGlobalErrorInterceptor(parentHttpClient);

parentHttpClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (!axios.isCancel(error)) {
      const status =
        typeof error === "object" && error !== null && "response" in error
          ? (error as { response?: { status?: number } }).response?.status
          : undefined;

      // خطاهایی که به صفحه اختصاصی منتقل می‌شوند، Toast تکراری ندارند.
      const handledByErrorPage = [403, 500, 502, 503].includes(status ?? -1);

      if (!handledByErrorPage) {
        useToastStore.getState().showToast({
          tone: "error",
          title: "خطا در ارتباط با سرور",
          description: getApiErrorMessage(error),
        });
      }
    }

    return Promise.reject(error);
  },
);
