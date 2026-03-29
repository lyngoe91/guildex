"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

interface NavProps {
  isDM?: boolean;
}

export default function Nav({ isDM }: NavProps) {
  const router = useRouter();

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <nav className="bg-slate-900 border-b border-white/10 px-4 py-3">
      <div className="max-w-5xl mx-auto flex items-center justify-between">
        <Link href="/dashboard" className="text-xl font-bold text-white">
          Guild<span className="text-purple-400">Ex</span>
        </Link>
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard"
            className="text-sm text-slate-300 hover:text-white transition-colors"
          >
            Dashboard
          </Link>
          <Link
            href="/marketplace"
            className="text-sm text-slate-300 hover:text-white transition-colors"
          >
            Marketplace
          </Link>
          {isDM && (
            <Link
              href="/dm"
              className="text-sm text-amber-400 hover:text-amber-300 transition-colors font-semibold"
            >
              DM Panel
            </Link>
          )}
          <button
            onClick={handleSignOut}
            className="text-sm text-slate-400 hover:text-white transition-colors"
          >
            Sign Out
          </button>
        </div>
      </div>
    </nav>
  );
}
