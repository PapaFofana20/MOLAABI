import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Icon } from "@/components/ui/Icon";
import { ROUTES } from "@/utils/constants";
import { lockBodyScroll, unlockBodyScroll } from "@/utils/helpers";
import { AdminSidebar } from "./AdminSidebar";
import { AdminTopbar } from "./AdminTopbar";

export function AdminLayout() {
  const { isAuthenticated, checking } = useAuth();
  const location = useLocation();
  const [drawer, setDrawer] = useState(false);

  useEffect(() => {
    setDrawer(false);
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  useEffect(() => {
    if (!drawer) return;
    lockBodyScroll();
    return () => unlockBodyScroll();
  }, [drawer]);

  // Validation réelle du jeton (expiration + révocation) avant tout accès à l'UI.
  if (checking) return null;
  if (!isAuthenticated) return <Navigate to={ROUTES.admin.login} replace state={{ from: location.pathname }} />;

  return (
    <div className="min-h-screen bg-ivory font-admin text-brown lg:p-4">
      <div className="mx-auto max-w-[1760px]">
        <div className="min-h-screen min-w-0 bg-champagne/45 lg:min-h-[calc(100vh-2rem)] lg:rounded-[2rem] lg:border lg:border-gold/25">
          <AdminTopbar onMenu={() => setDrawer(true)} />
          <main className="px-4 pb-12 sm:px-8">
            <Outlet />
          </main>
        </div>
      </div>

      {drawer &&
        createPortal(
          <div className="fixed inset-0 z-[90] font-admin lg:hidden">
            <div className="absolute inset-0 animate-fade-in bg-brown/50 backdrop-blur-sm" onClick={() => setDrawer(false)} aria-hidden="true" />
            <div className="absolute inset-y-0 left-0 w-[86%] max-w-xs animate-slide-in p-3">
              <AdminSidebar onNavigate={() => setDrawer(false)} />
              <button
                type="button"
                onClick={() => setDrawer(false)}
                aria-label="Fermer la navigation"
                className="absolute right-6 top-6 flex size-9 items-center justify-center rounded-full bg-champagne text-brown"
              >
                <Icon name="close" className="text-[20px]" />
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
