import {
    useCallback,
    useEffect,
    useRef,
    useState,
  } from "react";
  
  import axios from "axios";
  
  import { getAdminTickets } from "@/services/Admin/adminTicketService";
  
  import type {
    AdminTicket,
    AdminTicketCategory,
    AdminTicketStatus,
  } from "@/types/Admin/adminTicket";
  
  export function useAdminTickets() {
    const [data, setData] = useState<AdminTicket[]>([]);
  
    const [nextOffset, setNextOffset] = useState<number | null>(null);
  
    const [loading, setLoading] = useState(true);
  
    const [error, setError] = useState<string | null>(null);
  
    const [status, setStatus] = useState<AdminTicketStatus | "">("");
  
    const [category, setCategory] = useState<AdminTicketCategory | "">("");
  
    const [limit, setLimit] = useState(20);
  
    const [offset, setOffset] = useState(0);
  
    const requestId = useRef(0);
  
    const fetchData = useCallback(async () => {
      const currentRequestId = ++requestId.current;
  
      try {
        setLoading(true);
        setError(null);
  
        const response = await getAdminTickets({
          status: status || undefined,
          category: category || undefined,
          limit,
          offset,
        });
  
        if (currentRequestId !== requestId.current) return;
  
        setData(response.tickets);
        setNextOffset(response.next_offset ?? null);
      } catch (err: unknown) {
        if (currentRequestId !== requestId.current) return;
  
        if (axios.isAxiosError(err)) {
          console.error("Admin Tickets API Error:", {
            message: err.message,
            url: err.config?.url,
            status: err.response?.status,
            response: err.response?.data,
          });
  
          setError(
            err.response?.data?.message ??
              err.response?.data?.detail ??
              `خطا در دریافت تیکت‌ها (${
                err.response?.status ?? "Network Error"
              })`,
          );
        } else {
          console.error("Unexpected Ticket Error:", err);
  
          setError("خطای غیرمنتظره‌ای هنگام دریافت تیکت‌ها رخ داد.");
        }
  
        setData([]);
        setNextOffset(null);
      } finally {
        if (currentRequestId === requestId.current) {
          setLoading(false);
        }
      }
    }, [status, category, limit, offset]);
  
    useEffect(() => {
      void fetchData();
  
      return () => {
        requestId.current += 1;
      };
    }, [fetchData]);
  
    const changeStatus = useCallback(
      (value: AdminTicketStatus | "") => {
        setOffset(0);
        setStatus(value);
      },
      [],
    );
  
    const changeCategory = useCallback(
      (value: AdminTicketCategory | "") => {
        setOffset(0);
        setCategory(value);
      },
      [],
    );
  
    const changePage = useCallback(
      (newOffset: number) => {
        if (newOffset < 0 || newOffset === offset) return;
  
        if (newOffset > offset) {
          if (nextOffset === null || newOffset !== nextOffset) return;
        }
  
        setOffset(newOffset);
      },
      [offset, nextOffset],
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
      loading,
      error,
  
      status,
      category,
  
      limit,
      offset,
      nextOffset,
  
      changeStatus,
      changeCategory,
      changePage,
      changeLimit,
  
      refresh,
    };
  }