import axios from "axios";
import { attachSessionInterceptors } from "./sessionInterceptors";

export const axiosInstance = axios.create({
  baseURL: "/api",
  headers: { "Content-Type": "application/json" },
});

attachSessionInterceptors(axiosInstance, "employer");
