import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Nav from "@/components/Nav";
import MarketplaceClient from "./MarketplaceClient";
import type { Listing } from "@/types/database";

export default async function MarketplacePage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, username, product_id, is_dm")
    .eq("id", user.id)
    .single();

  const { data: listings } = await supabase
    .from("listings")
    .select(
      `*,
      profile:profiles(id, username),
      product:products(id, name)`
    )
    .eq("is_active", true)
    .gt("quantity", 0)
    .order("created_at", { ascending: false });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white">
      <Nav isDM={profile?.is_dm} />
      <div className="max-w-5xl mx-auto px-4 py-8">
        <MarketplaceClient
          currentUserId={user.id}
          listings={(listings ?? []) as Listing[]}
        />
      </div>
    </div>
  );
}
