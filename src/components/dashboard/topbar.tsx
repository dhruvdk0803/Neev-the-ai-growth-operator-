"use client";

import { useRouter } from "next/navigation";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { ChevronDown, LogOut, Plus, RefreshCw } from "lucide-react";
import { useState } from "react";
import { signOut } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";

export function Topbar({
  business,
  businesses,
  userName,
}: {
  business: { id: string; name: string };
  businesses: { id: string; name: string }[];
  userName: string;
}) {
  const router = useRouter();
  const [rerunning, setRerunning] = useState(false);

  async function rerun() {
    setRerunning(true);
    try {
      await fetch(`/api/businesses/${business.id}/analyze`, { method: "POST" });
      router.push(`/dashboard/${business.id}`);
      router.refresh();
    } finally {
      setRerunning(false);
    }
  }

  return (
    <header className="sticky top-0 z-20 border-b border-black/[0.06] bg-sand/90 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-[1280px] items-center justify-between px-6 lg:px-10">
        {/* Business switcher */}
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button className="flex cursor-pointer items-center gap-2 rounded-[12px] px-3 py-2 text-sm font-bold text-charcoal transition-colors hover:bg-black/[0.05]">
              {business.name}
              <ChevronDown className="size-4 text-muted" />
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="start"
              sideOffset={6}
              className="card z-50 min-w-52 p-1.5"
            >
              {businesses.map((b) => (
                <DropdownMenu.Item
                  key={b.id}
                  className="cursor-pointer rounded-[10px] px-3 py-2 text-sm font-medium outline-none data-[highlighted]:bg-sand"
                  onSelect={() => router.push(`/dashboard/${b.id}`)}
                >
                  {b.name}
                </DropdownMenu.Item>
              ))}
              <DropdownMenu.Separator className="my-1.5 h-px bg-black/[0.06]" />
              <DropdownMenu.Item
                className="flex cursor-pointer items-center gap-2 rounded-[10px] px-3 py-2 text-sm font-medium text-terracotta outline-none data-[highlighted]:bg-sand"
                onSelect={() => router.push("/onboarding")}
              >
                <Plus className="size-4" /> Add business
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>

        <div className="flex items-center gap-3">
          <Button variant="secondary" size="sm" onClick={rerun} loading={rerunning}>
            <RefreshCw className="size-3.5" /> Re-run analysis
          </Button>

          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button className="flex size-9 cursor-pointer items-center justify-center rounded-full bg-charcoal text-sm font-bold text-white">
                {userName.charAt(0).toUpperCase()}
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content align="end" sideOffset={6} className="card z-50 min-w-44 p-1.5">
                <div className="px-3 py-2 text-sm font-medium text-muted">{userName}</div>
                <DropdownMenu.Separator className="my-1 h-px bg-black/[0.06]" />
                <DropdownMenu.Item
                  className="flex cursor-pointer items-center gap-2 rounded-[10px] px-3 py-2 text-sm font-medium outline-none data-[highlighted]:bg-sand"
                  onSelect={async () => {
                    await signOut();
                    router.push("/");
                  }}
                >
                  <LogOut className="size-4" /> Sign out
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>
      </div>
    </header>
  );
}
