import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { AnnouncementBar } from "./AnnouncementBar";
import { PublicFooter } from "./PublicFooter";
import { PublicHeader } from "./PublicHeader";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);
  return null;
}

export function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-ivory font-sans text-brown">
      <ScrollToTop />
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:bg-brown focus:px-4 focus:py-2 focus:text-ivory"
      >
        Aller au contenu
      </a>
      <AnnouncementBar />
      <PublicHeader />
      <main id="contenu" className="flex-1">
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  );
}
