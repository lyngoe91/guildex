"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Listing } from "@/types/database";

interface Props {
  currentUserId: string;
  listings: Listing[];
}

export default function MarketplaceClient({ currentUserId, listings: initialListings }: Props) {
  const supabase = createClient();
  const [listings, setListings] = useState(initialListings);
  const [buyingId, setBuyingId] = useState<string | null>(null);
  const [status, setStatus] = useState<{ id: string; msg: string; ok: boolean } | null>(null);

  // Real-time updates for all listings
  useEffect(() => {
    const channel = supabase
      .channel("marketplace-listings")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "listings" },
        async () => {
          const { data } = await supabase
            .from("listings")
            .select(
              `*,
              profile:profiles(id, username),
              product:products(id, name)`
            )
            .eq("is_active", true)
            .gt("quantity", 0)
            .order("created_at", { ascending: false });
          if (data) setListings(data as Listing[]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase]);

  async function handleBuy(listing: Listing) {
    setBuyingId(listing.id);
    setStatus(null);

    // Decrement quantity or mark inactive if last one
    const newQty = listing.quantity - 1;
    const { error } = await supabase
      .from("listings")
      .update({
        quantity: newQty,
        is_active: newQty > 0,
      })
      .eq("id", listing.id)
      .eq("is_active", true); // optimistic lock: only update if still active

    setBuyingId(null);
    if (error) {
      setStatus({ id: listing.id, msg: `Purchase failed: ${error.message}`, ok: false });
    } else {
      setStatus({ id: listing.id, msg: "Purchased!", ok: true });
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Marketplace</h1>
        <p className="text-slate-400 mt-1">
          {listings.length} active listing{listings.length !== 1 ? "s" : ""}
        </p>
      </div>

      {listings.length === 0 ? (
        <div className="text-center py-16 bg-white/5 border border-white/10 rounded-xl">
          <p className="text-slate-400 text-lg">No listings right now.</p>
          <p className="text-slate-500 text-sm mt-2">
            Players can list their products from the Dashboard.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {listings.map((listing) => {
            const isOwn = listing.player_id === currentUserId;
            const statusForThis = status?.id === listing.id ? status : null;

            return (
              <div
                key={listing.id}
                className="bg-white/5 border border-white/10 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <p className="text-lg font-semibold text-white">
                    {listing.product?.name ?? "Unknown Item"}
                  </p>
                  <p className="text-sm text-slate-400 mt-0.5">
                    Sold by{" "}
                    <span className="text-purple-400">
                      {listing.profile?.username ?? "Unknown"}
                    </span>
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Qty available: {listing.quantity}
                  </p>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xl font-bold text-yellow-400">
                    {listing.price.toFixed(2)}g
                  </span>

                  {isOwn ? (
                    <span className="text-xs text-slate-500 italic">
                      Your listing
                    </span>
                  ) : (
                    <button
                      onClick={() => handleBuy(listing)}
                      disabled={buyingId === listing.id}
                      className="bg-purple-600 hover:bg-purple-500 disabled:bg-purple-800 disabled:cursor-not-allowed text-white text-sm font-semibold py-1.5 px-4 rounded-lg transition-colors"
                    >
                      {buyingId === listing.id ? "Buying…" : "Buy"}
                    </button>
                  )}
                </div>

                {statusForThis && (
                  <p
                    className={`text-xs ${
                      statusForThis.ok ? "text-green-400" : "text-red-400"
                    }`}
                  >
                    {statusForThis.msg}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
