import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Nav from "@/components/Nav";
import DMPanelClient from "./DMPanelClient";
import type { Material } from "@/types/database";

export default async function DMPanelPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, username, is_dm")
    .eq("id", user.id)
    .single();

  // Only DMs can access this page
  if (!profile?.is_dm) {
    redirect("/dashboard");
  }

  const { data: materials } = await supabase
    .from("materials")
    .select("*")
    .order("name");

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-amber-950 to-slate-900 text-white">
      <Nav isDM={true} />
      <div className="max-w-5xl mx-auto px-4 py-8">
        <DMPanelClient materials={(materials ?? []) as Material[]} />
      </div>
    </div>
  );
}
