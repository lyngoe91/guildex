import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Nav from "@/components/Nav";
import PlayerDashboardClient from "./PlayerDashboardClient";
import type { Profile, Listing } from "@/types/database";

export default async function DashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  // Load the player's profile with their product and materials
  const { data: profile } = await supabase
    .from("profiles")
    .select(
      `*, product:products(
        id, name,
        material_1:materials!products_material_1_id_fkey(id, name, base_price, modifier),
        material_2:materials!products_material_2_id_fkey(id, name, base_price, modifier),
        material_3:materials!products_material_3_id_fkey(id, name, base_price, modifier)
      )`
    )
    .eq("id", user.id)
    .single();

  // Load the player's active listings
  const { data: listings } = await supabase
    .from("listings")
    .select("*")
    .eq("player_id", user.id)
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white">
      <Nav isDM={profile?.is_dm} />
      <div className="max-w-5xl mx-auto px-4 py-8">
        <PlayerDashboardClient
          profile={profile as Profile}
          listings={(listings ?? []) as Listing[]}
        />
      </div>
    </div>
  );
}
