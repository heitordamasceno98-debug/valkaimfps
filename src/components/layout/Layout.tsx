import { Outlet } from "react-router-dom";
import Sidebar from "@/components/layout/Sidebar";
import MobileHeader from "@/components/layout/MobileHeader";
import MobileNav from "@/components/layout/MobileNav";

export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col md:flex-row bg-background text-foreground">
      {/* Mobile Top Header (Android / Mobile) */}
      <MobileHeader />

      {/* Desktop Fixed Sidebar */}
      <Sidebar />

      {/* Main content area — offset by sidebar width on desktop, padding-bottom for MobileNav on mobile */}
      <main
        className="ml-0 md:ml-[260px] flex-1 overflow-y-auto px-4 md:px-8 py-4 md:py-6 pb-24 md:pb-6"
        style={{ minHeight: "100vh" }}
      >
        <Outlet />
      </main>

      {/* Mobile Bottom Navigation (Android / Mobile) */}
      <MobileNav />
    </div>
  );
}
