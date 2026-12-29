"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { FaCheckCircle, FaExclamationCircle } from "react-icons/fa";
import { apiErrorMessage } from "@/lib/apiError";

type Toast = { id: number; text: string; tone: "success" | "error" };

type ToastApi = {
  success: (text: string) => void;
  /** Accepts an API error and shows its message. */
  error: (error: unknown) => void;
};

const ToastContext = createContext<ToastApi>({ success: () => {}, error: () => {} });

export const useToast = () => useContext(ToastContext);

let nextId = 1;

export default function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const show = useCallback((text: string, tone: Toast["tone"]) => {
    const id = nextId++;
    setToasts((items) => [...items, { id, text, tone }]);
    setTimeout(() => setToasts((items) => items.filter((item) => item.id !== id)), 5000);
  }, []);

  const [api] = useState<ToastApi>(() => ({
    success: (text) => show(text, "success"),
    error: (error) => show(apiErrorMessage(error), "error"),
  }));

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-[60] flex flex-col items-center gap-2 sm:items-end"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex max-w-sm items-center gap-3 rounded-control px-4 py-3 text-sm font-semibold shadow-lift ${
              toast.tone === "success"
                ? "bg-success text-on-success"
                : "bg-error text-on-error"
            }`}
          >
            {toast.tone === "success" ? (
              <FaCheckCircle className="shrink-0" aria-hidden />
            ) : (
              <FaExclamationCircle className="shrink-0" aria-hidden />
            )}
            {toast.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
