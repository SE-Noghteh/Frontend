
import {
    useCallback,
    useEffect,
    useRef,
    useState,
  } from "react";
  import axios from "axios";
  
  interface AdminListResponse<T> {
    data: T[];
    total: number;
  }
  
  interface UseAdminListOptions<T, P> {
    fetcher: (params: P) => Promise<AdminListResponse<T>>;
    initialParams: P;
    initialLimit?: number;
  }
  
  export function useAdminList<T, P extends object>({
    fetcher,
    initialParams,
    initialLimit = 20,
  }: UseAdminListOptions<T, P>) {
    const [data, setData] = useState<T[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
  
    const [params, setParams] = useState<P>(initialParams);
    const [limit, setLimit] = useState(() =>
      Math.min(100, Math.max(1, Math.floor(initialLimit))),
    );
    const [offset, setOffset] = useState(0);
  
    const requestId = useRef(0);
  
    const fetchData = useCallback(async () => {
      const currentRequestId = ++requestId.current;
  
      try {
        setLoading(true);
        setError(null);
  
        const response = await fetcher({
          ...params,
          limit,
          offset,
        });
  
        if (currentRequestId !== requestId.current) return;
  
        setData(response.data);
        setTotal(response.total);
      } catch (err: unknown) {
        if (currentRequestId !== requestId.current) return;
  
        if (axios.isAxiosError(err)) {
          console.error("Admin API Error:", {
            message: err.message,
            url: err.config?.url,
            baseURL: err.config?.baseURL,
            method: err.config?.method,
            status: err.response?.status,
            response: err.response?.data,
            requestHeaders: err.config?.headers,
          });
  
          setError(
            err.response?.data?.message ??
              err.response?.data?.detail ??
              `خطا در ارتباط با سرور (${
                err.response?.status ?? "Network Error"
              })`,
          );
        } else {
          console.error("Unexpected Admin Error:", err);
          setError("خطای غیرمنتظره‌ای هنگام دریافت اطلاعات رخ داد.");
        }
  
        setData([]);
        setTotal(0);
      } finally {
        if (currentRequestId === requestId.current) {
          setLoading(false);
        }
      }
    }, [fetcher, params, limit, offset]);
  
    useEffect(() => {
      void fetchData();
  
      return () => {
        requestId.current += 1;
      };
    }, [fetchData]);
  
    const updateParams = useCallback((newParams: Partial<P>) => {
      setOffset(0);
  
      setParams((current) => ({
        ...current,
        ...newParams,
      }));
    }, []);
  
    const changePage = useCallback(
      (newOffset: number) => {
        const maxOffset = Math.max(0, total - 1);
        setOffset(Math.min(Math.max(0, newOffset), maxOffset));
      },
      [total],
    );
  
    const changeLimit = useCallback((newLimit: number) => {
      if (!Number.isFinite(newLimit)) return;
  
      const normalizedLimit = Math.min(
        100,
        Math.max(1, Math.floor(newLimit)),
      );
  
      setOffset(0);
      setLimit(normalizedLimit);
    }, []);
  
    const refresh = useCallback(() => {
      void fetchData();
    }, [fetchData]);
  
    return {
      data,
      total,
      loading,
      error,
      params,
      offset,
      limit,
      updateParams,
      changePage,
      changeLimit,
      refresh,
    };
  }
  