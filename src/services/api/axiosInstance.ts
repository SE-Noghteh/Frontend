import axios from "axios";

import { attachSessionInterceptors } from "./sessionInterceptors";
import { attachGlobalErrorInterceptor } from "./errorInterceptors";

export const axiosInstance = axios.create({
  baseURL: "/api",
  headers: { "Content-Type": "application/json" },
});

// ابتدا مدیریت نشست
attachSessionInterceptors(axiosInstance, "employer");

// سپس مدیریت خطاهای عمومی
attachGlobalErrorInterceptor(axiosInstance);
