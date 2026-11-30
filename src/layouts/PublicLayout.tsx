/**
 * Layout of the public pages (landing, search, FAQ, support).
 * Header and Footer are placeholders owned by other tasks.
 */

import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";

import { Footer } from "@/components/shared/Footer/Footer";
import { Header } from "@/components/shared/Header/Header";

import "@/styles/public-pages.css";

export default function PublicLayout() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (hash) {
        const element = document.getElementById(
          hash.slice(1)
        );

        element?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      } else {
        window.scrollTo({
          top: 0,
          behavior: "instant",
        });
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [pathname, hash]);

  return (
    <div className="flex min-h-svh flex-col bg-background-page text-text-primary">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
