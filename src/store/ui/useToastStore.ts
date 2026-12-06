import { create } from "zustand";

export type ToastTone = "success" | "error" | "info";

export interface ToastMessage {
  id: number;
  title: string;
  description?: string;
  tone: ToastTone;
}

interface ToastState {
  toast: ToastMessage | null;
  showToast: (toast: Omit<ToastMessage, "id">) => void;
  hideToast: () => void;
}

let nextId = 1;

export const useToastStore = create<ToastState>((set) => ({
  toast: null,
  showToast: (toast) =>
    set((state) => {
      const current = state.toast;
      if (
        current &&
        current.title === toast.title &&
        current.description === toast.description &&
        current.tone === toast.tone
      ) {
        return state;
      }

      return { toast: { ...toast, id: nextId++ } };
    }),
  hideToast: () => set({ toast: null }),
}));
