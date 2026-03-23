"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { motion } from "framer-motion";
import {
  BarChart3,
  List,
  SlidersHorizontal,
  LogOut,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: BarChart3 },
  { href: "/bids", label: "Bid Tracker", icon: List },
  { href: "/settings", label: "Settings", icon: SlidersHorizontal },
];

export function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-64 flex-col border-r border-gray-200 bg-white">
      {/* Logo */}
      <div className="flex h-16 items-center gap-3 px-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-black">
          <span className="text-white font-bold text-sm">C</span>
        </div>
        <div>
          <h1 className="text-base font-semibold text-black tracking-tight">Upwork CRM</h1>
          <p className="text-[11px] text-gray-400 font-medium">by <a href="https://creatiqo.com" target="_blank" rel="noopener noreferrer" className="text-gray-500 hover:text-black transition-colors">Creatiqo</a></p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4">
        <div className="space-y-1">
          {navItems.map((item) => {
            const isActive = pathname === item.href || pathname?.startsWith(item.href + "/");
            return (
              <Link key={item.href} href={item.href}>
                <motion.div
                  className={cn(
                    "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "text-black"
                      : "text-gray-500 hover:text-black hover:bg-gray-50"
                  )}
                  whileTap={{ scale: 0.98 }}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeTab"
                      className="absolute inset-0 rounded-lg bg-gray-100 border border-gray-200"
                      transition={{ type: "spring", bounce: 0.15, duration: 0.5 }}
                    />
                  )}
                  <item.icon className="relative z-10 h-[18px] w-[18px]" />
                  <span className="relative z-10">{item.label}</span>
                  {isActive && (
                    <ChevronRight className="relative z-10 ml-auto h-4 w-4 opacity-40" />
                  )}
                </motion.div>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* User section */}
      <div className="px-6 pb-2">
        <a href="https://creatiqo.com" target="_blank" rel="noopener noreferrer" className="text-[10px] text-gray-300 hover:text-gray-500 transition-colors">
          creatiqo.com
        </a>
      </div>
      <div className="border-t border-gray-200 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-black text-sm font-semibold text-white">
            {session?.user?.name?.[0]?.toUpperCase() || "U"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-black truncate">
              {session?.user?.name || "User"}
            </p>
            <p className="text-xs text-gray-400 truncate">
              {session?.user?.email}
            </p>
          </div>
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="rounded-lg p-2 text-gray-400 hover:text-black hover:bg-gray-100 transition-colors"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
