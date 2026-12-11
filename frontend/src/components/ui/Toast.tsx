import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Icon } from "./Icon";

interface ToastInput {
  title: string;
  description?: string;
  icon?: string;
  action?: { label: string; to: string };
}

interface ToastItem extends ToastInput {
  id: number;
}

const ToastContext = createContext<(toast: ToastInput) => void>(() => undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const push = useCallback((toast: ToastInput) => {
    const id = Date.now() + Math.random();
    setItems((prev) => [...prev.slice(-2), { ...toast, id }]);
    setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), 4200);
  }, []);

  // Les services (stockage, pagination) ne peuvent pas afficher d'UI :
  // ils émettent un événement, le toast central le rend visible.
  useEffect(() => {
    const onStorageError = () =>
      push({
        title: "Stockage du navigateur saturé",
        description: "Certaines données ne seront pas conservées après rechargement.",
        icon: "error",
      });
    const onPagination = (event: Event) => {
      const detail = (event as CustomEvent<{ path?: string; count?: number }>).detail ?? {};
      push({
        title: "Liste tronquée",
        description: `${detail.path ?? "Des données"} : au-delà de ${detail.count ?? 2000} éléments, tout n'est pas affiché.`,
        icon: "info",
      });
    };
    window.addEventListener("molaabi:storage-error", onStorageError);
    window.addEventListener("molaabi:pagination-warning", onPagination);
    return () => {
      window.removeEventListener("molaabi:storage-error", onStorageError);
      window.removeEventListener("molaabi:pagination-warning", onPagination);
    };
  }, [push]);

  const value = useMemo(() => push, [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-[120] flex flex-col items-center gap-2 px-4 sm:bottom-8"
      >
        {items.map((t) => (
          <div
            key={t.id}
            role="status"
            className="pointer-events-auto flex w-full max-w-md animate-pop items-start gap-3 rounded-2xl border border-gold/50 bg-brown px-5 py-4 text-ivory shadow-lift"
          >
            <Icon name={t.icon ?? "check_circle"} className="mt-0.5 text-gold" filled />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{t.title}</p>
              {t.description && <p className="mt-0.5 text-sm text-ivory/75">{t.description}</p>}
            </div>
            {t.action && (
              <Link to={t.action.to} className="shrink-0 self-center text-xs font-semibold uppercase tracking-widest text-gold hover:text-ivory">
                {t.action.label}
              </Link>
            )}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
