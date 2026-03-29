"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Profile, Listing, Material } from "@/types/database";

interface Props {
  profile: Profile | null;
  listings: Listing[];
}

function calcManufacturingCost(profile: Profile | null): number {
  if (!profile?.product) return 0;
  const { material_1, material_2, material_3 } = profile.product;
  const mats = [material_1, material_2, material_3].filter(Boolean) as Material[];
  return mats.reduce((sum, m) => sum + m.base_price * m.modifier, 0);
}

export default function PlayerDashboardClient({ profile: initialProfile, listings: initialListings }: Props) {
  const supabase = createClient();
  const [profile, setProfile] = useState(initialProfile);
  const [listings, setListings] = useState(initialListings);
  const [price, setPrice] = useState<string>("");
  const [quantity, setQuantity] = useState<string>("1");
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const manufacturingCost = calcManufacturingCost(profile);
  const sellingPrice = parseFloat(price) || 0;
  const profit = sellingPrice - manufacturingCost;

  // Subscribe to material changes for real-time cost updates
  useEffect(() => {
    if (!profile?.id) return;

    const profileId = profile.id;
    const channel = supabase
      .channel("materials-changes")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "materials" },
        async () => {
          // Reload profile to get updated material costs
          const { data } = await supabase
            .from("profiles")
            .select(
              `*, product:products(
                id, name,
                material_1:materials!products_material_1_id_fkey(id, name, base_price, modifier),
                material_2:materials!products_material_2_id_fkey(id, name, base_price, modifier),
                material_3:materials!products_material_3_id_fkey(id, name, base_price, modifier)
              )`
            )
            .eq("id", profileId)
            .single();
          if (data) setProfile(data as Profile);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile?.id, supabase]);

  // Subscribe to own listing changes
  useEffect(() => {
    if (!profile?.id) return;

    const profileId = profile.id;
    const channel = supabase
      .channel("own-listings")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "listings",
          filter: `player_id=eq.${profileId}`,
        },
        async () => {
          const { data } = await supabase
            .from("listings")
            .select("*")
            .eq("player_id", profileId)
            .eq("is_active", true)
            .order("created_at", { ascending: false });
          if (data) setListings(data as Listing[]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile?.id, supabase]);

  async function handleList(e: React.FormEvent) {
    e.preventDefault();
    if (!profile?.product_id) return;

    const priceVal = parseFloat(price);
    const quantityVal = parseInt(quantity, 10);
    if (isNaN(priceVal) || priceVal <= 0) {
      setStatus("Please enter a valid price.");
      return;
    }
    if (isNaN(quantityVal) || quantityVal < 1) {
      setStatus("Please enter a valid quantity.");
      return;
    }

    setLoading(true);
    setStatus(null);

    const { error } = await supabase.from("listings").insert({
      player_id: profile.id,
      product_id: profile.product_id,
      price: priceVal,
      quantity: quantityVal,
      is_active: true,
    });

    setLoading(false);
    if (error) {
      setStatus(`Error: ${error.message}`);
    } else {
      setStatus("Listed successfully!");
      setPrice("");
      setQuantity("1");
    }
  }

  const handleRemoveListing = useCallback(
    async (listingId: string) => {
      await supabase
        .from("listings")
        .update({ is_active: false })
        .eq("id", listingId);
    },
    [supabase]
  );

  if (!profile) {
    return (
      <div className="text-center py-16">
        <p className="text-slate-400 text-lg">
          Your profile is being set up… Please refresh in a moment.
        </p>
      </div>
    );
  }

  if (!profile.product) {
    return (
      <div className="text-center py-16">
        <p className="text-slate-400 text-lg">
          No product assigned yet. Ask your Dungeon Master to set up the game.
        </p>
      </div>
    );
  }

  const mats = [
    profile.product.material_1,
    profile.product.material_2,
    profile.product.material_3,
  ].filter(Boolean) as Material[];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">
          Welcome, <span className="text-purple-400">{profile.username}</span>!
        </h1>
        <p className="text-slate-400 mt-1">Your player dashboard</p>
      </div>

      {/* Product Card */}
      <div className="bg-white/5 border border-white/10 rounded-xl p-6">
        <h2 className="text-xl font-semibold mb-4">
          Your Product:{" "}
          <span className="text-purple-400">{profile.product.name}</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          {mats.map((mat, i) => (
            <div
              key={mat.id}
              className="bg-white/5 border border-white/10 rounded-lg p-4"
            >
              <p className="text-xs text-slate-400 uppercase tracking-wide mb-1">
                Material {i + 1}
              </p>
              <p className="font-medium text-white">{mat.name}</p>
              <p className="text-sm text-slate-300 mt-1">
                Base:{" "}
                <span className="text-yellow-400">{mat.base_price.toFixed(2)}g</span>
              </p>
              <p className="text-sm text-slate-300">
                Modifier:{" "}
                <span
                  className={
                    mat.modifier > 1
                      ? "text-red-400"
                      : mat.modifier < 1
                      ? "text-green-400"
                      : "text-slate-400"
                  }
                >
                  ×{mat.modifier.toFixed(2)}
                </span>
              </p>
              <p className="text-sm font-semibold text-white mt-1">
                Cost: {(mat.base_price * mat.modifier).toFixed(2)}g
              </p>
            </div>
          ))}
        </div>

        <div className="border-t border-white/10 pt-4">
          <p className="text-lg">
            Manufacturing Cost:{" "}
            <span className="font-bold text-yellow-400">
              {manufacturingCost.toFixed(2)}g
            </span>
          </p>
        </div>
      </div>

      {/* List Item Form */}
      <div className="bg-white/5 border border-white/10 rounded-xl p-6">
        <h2 className="text-xl font-semibold mb-4">List Item for Sale</h2>
        <form onSubmit={handleList} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">
                Selling Price (gold)
              </label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder={`Min cost: ${manufacturingCost.toFixed(2)}g`}
                className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              {price && (
                <p
                  className={`text-sm mt-1 ${
                    profit >= 0 ? "text-green-400" : "text-red-400"
                  }`}
                >
                  Profit: {profit >= 0 ? "+" : ""}
                  {profit.toFixed(2)}g per item
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">
                Quantity
              </label>
              <input
                type="number"
                min="1"
                step="1"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
          </div>

          {status && (
            <p
              className={`text-sm ${
                status.startsWith("Error")
                  ? "text-red-400"
                  : "text-green-400"
              }`}
            >
              {status}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="bg-purple-600 hover:bg-purple-500 disabled:bg-purple-800 disabled:cursor-not-allowed text-white font-semibold py-2.5 px-6 rounded-lg transition-colors"
          >
            {loading ? "Listing…" : "List Item"}
          </button>
        </form>
      </div>

      {/* Active Listings */}
      <div>
        <h2 className="text-xl font-semibold mb-4">Your Active Listings</h2>
        {listings.length === 0 ? (
          <p className="text-slate-400">No active listings. List an item above!</p>
        ) : (
          <div className="space-y-3">
            {listings.map((listing) => (
              <div
                key={listing.id}
                className="bg-white/5 border border-white/10 rounded-lg px-4 py-3 flex items-center justify-between"
              >
                <div>
                  <p className="font-medium text-white">
                    {profile.product!.name}
                  </p>
                  <p className="text-sm text-slate-400">
                    {listing.quantity} × {listing.price.toFixed(2)}g each
                  </p>
                </div>
                <button
                  onClick={() => handleRemoveListing(listing.id)}
                  className="text-sm text-red-400 hover:text-red-300 transition-colors"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
