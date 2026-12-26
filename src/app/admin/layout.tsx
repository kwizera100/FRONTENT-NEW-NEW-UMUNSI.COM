"use client";

import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  FileText,
  Image,
  FolderTree,
  Settings,
  LogOut,
  Menu,
  X,
  PenSquare,
  Eye,
  Users,
  Crown,
  MessageCircle,
  Coins,
  CreditCard,
  Music,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/posts", label: "Articles", icon: FileText },
  { href: "/admin/posts/new", label: "New Article", icon: PenSquare },
  { href: "/admin/media", label: "Media", icon: Image },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/comments", label: "Comments", icon: MessageCircle },
  { href: "/admin/earnings", label: "Earnings", icon: Coins },
  { href: "/admin/d2f", label: "Music Sales", icon: Music },
  { href: "/admin/payment", label: "Payment & Ads", icon: Crown },
  { href: "/admin/payments", label: "Payments", icon: CreditCard },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userRole, setUserRole] = useState<string>("ADMIN");
  const [userName, setUserName] = useState<string>("Admin");
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    // Ads must never run inside the dashboard. If the ad script is already
    // loaded (arrived here from a public page without a full page load),
    // reload once so the page comes back without it.
    try {
      if (!document.querySelector('script[src*="adsbygoogle"]')) {
        sessionStorage.removeItem("umunsi_admin_noads_reload");
      } else if (!sessionStorage.getItem("umunsi_admin_noads_reload")) {
        sessionStorage.setItem("umunsi_admin_noads_reload", "1");
        window.location.reload();
      }
    } catch {}
  }, []);

  useEffect(() => {
    const isAuthed = localStorage.getItem("umunsi_admin_auth") === "true";
    if (!isAuthed && pathname !== "/admin/login") {
      router.push("/admin/login");
      return;
    }
    try {
      const userStr = localStorage.getItem("umunsi_admin_user");
      if (userStr) {
        const user = JSON.parse(userStr);
        const role = (user.role || "ADMIN").toUpperCase();
        setUserRole(role);
        const name = [user.firstName, user.lastName].filter(Boolean).join(" ") || user.username || user.email || "Admin";
        setUserName(name);
      }
    } catch {
      // keep defaults
    }
  }, [pathname, router]);

  const isLoginPage = pathname === "/admin/login";
  if (isLoginPage) return <>{children}</>;

  const visibleNavItems = navItems.filter((item) => {
    if (userRole === "AUTHOR") {
      return ["/admin", "/admin/posts", "/admin/posts/new", "/admin/earnings"].includes(item.href);
    }
    if (item.href === "/admin/users" || item.href === "/admin/settings" || item.href === "/admin/comments" || item.href === "/admin/payment" || item.href === "/admin/payments") {
      return userRole === "ADMIN";
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-ink-50 flex">
      {/* Sidebar */}
      {sidebarOpen && (
        <div className="fixed top-16 left-3 z-50 bg-white rounded-xl shadow-2xl p-4 w-72 max-w-[calc(100vw-1.5rem)] border border-gray-200 flex flex-col max-h-[80vh]">
          <div className="flex items-center justify-between mb-3 shrink-0">
            <h3 className="text-sm font-bold text-gray-900">Navigation</h3>
            <button
              onClick={() => setSidebarOpen(false)}
              className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="w-4 h-4 text-gray-500" />
            </button>
          </div>
          <nav className="space-y-1 overflow-y-auto flex-1 pr-1">
            {visibleNavItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-3 px-4 py-3 hover:bg-gray-100 rounded-lg text-gray-700 font-medium transition-colors"
              >
                <item.icon className="w-5 h-5 text-gray-500 shrink-0" />
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-3 pt-3 border-t border-gray-200 shrink-0">
            <button
              onClick={() => {
                localStorage.removeItem("umunsi_admin_auth");
                localStorage.removeItem("umunsi_admin_token");
                localStorage.removeItem("umunsi_admin_user");
                router.push("/admin/login");
              }}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-red-50 rounded-lg text-gray-700 font-medium transition-colors"
            >
              <LogOut className="w-5 h-5 text-gray-500 shrink-0" />
              Logout
            </button>
          </div>
        </div>
      )}


      {/* Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main content */}
      <div className="flex-1 min-w-0 flex flex-col w-full">
        {/* Top bar */}
        <header className="h-16 bg-white border-b border-ink-100 flex items-center justify-between px-4 lg:px-6 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 rounded-lg hover:bg-ink-50"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <h1 className="text-lg font-bold text-ink-900">
              {visibleNavItems.find((item) =>
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href)
              )?.label || "Admin"}
            </h1>
          </div>
          <Link href="/admin/profile" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-400 to-brand-700 flex items-center justify-center text-white font-bold text-sm group-hover:ring-2 group-hover:ring-brand-300 transition-all">
              {userName.charAt(0).toUpperCase()}
            </div>
            <div className="hidden sm:block">
              <span className="text-sm font-semibold text-ink-700 block leading-tight group-hover:text-brand-600 transition-colors">
                {userName}
              </span>
              <span className={`text-xs font-bold ${userRole === "ADMIN" ? "text-red-500" : "text-blue-500"}`}>
                {userRole}
              </span>
            </div>
          </Link>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
