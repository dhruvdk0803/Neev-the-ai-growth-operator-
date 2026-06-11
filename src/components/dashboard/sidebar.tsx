"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  CalendarCheck,
  FileText,
  LayoutDashboard,
  MessageSquare,
  Search,
  Settings,
  Target,
  Users,
} from "lucide-react";
import { NeevLogo } from "@/components/logo";
import { cn } from "@/lib/utils";

const NAV = [
  { segment: "", label: "Overview", icon: LayoutDashboard },
  { segment: "analysis", label: "Business Analysis", icon: Building2 },
  { segment: "competitors", label: "Competitors", icon: Users },
  { segment: "seo", label: "SEO", icon: Search },
  { segment: "content", label: "Content", icon: FileText },
  { segment: "leads", label: "Leads", icon: Target },
  { segment: "roadmap", label: "Growth Roadmap", icon: CalendarCheck },
  { segment: "consultant", label: "AI Consultant", icon: MessageSquare },
];

export function Sidebar({ businessId }: { businessId: string }) {
  const pathname = usePathname();
  const base = `/dashboard/${businessId}`;

  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col bg-charcoal lg:flex">
      <div className="px-5 py-6">
        <Link href="/">
          <NeevLogo dark />
        </Link>
      </div>

      <nav className="flex-1 space-y-1 px-3">
        {NAV.map((item) => {
          const href = item.segment ? `${base}/${item.segment}` : base;
          const active = item.segment
            ? pathname.startsWith(href)
            : pathname === base;
          return (
            <Link
              key={item.label}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-sm font-medium transition-colors duration-200",
                active
                  ? "bg-terracotta text-white"
                  : "text-white/60 hover:bg-white/[0.07] hover:text-white"
              )}
            >
              <item.icon className="size-[18px]" strokeWidth={1.75} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="px-3 pb-6">
        <Link
          href="/settings"
          className={cn(
            "flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-sm font-medium transition-colors duration-200",
            pathname.startsWith("/settings")
              ? "bg-terracotta text-white"
              : "text-white/60 hover:bg-white/[0.07] hover:text-white"
          )}
        >
          <Settings className="size-[18px]" strokeWidth={1.75} />
          Settings
        </Link>
      </div>
    </aside>
  );
}
