"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function SignOutButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={isPending}
      className="border border-black/14 bg-white/60 px-4 py-2 text-[11px] uppercase tracking-[0.18em] text-black/72 disabled:cursor-not-allowed disabled:opacity-60"
      onClick={() => {
        startTransition(async () => {
          const supabase = createClient();
          await supabase.auth.signOut();
          router.push("/projects");
          router.refresh();
        });
      }}
    >
      {isPending ? "退出中..." : "退出登录"}
    </button>
  );
}
