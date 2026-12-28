export const ticketQueryKeys = {
    all: ["admin-tickets"] as const,
  
    lists: () => [...ticketQueryKeys.all, "list"] as const,
  
    list: (filters: {
      status?: string;
      category?: string;
      limit: number;
      offset: number;
    }) => [...ticketQueryKeys.lists(), filters] as const,
  
    details: () => [...ticketQueryKeys.all, "detail"] as const,
  
    detail: (id: number) =>
      [...ticketQueryKeys.details(), id] as const,
  };