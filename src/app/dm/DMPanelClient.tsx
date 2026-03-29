"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Material } from "@/types/database";

interface Props {
  materials: Material[];
}

const PRESET_EVENTS = [
  { label: "⚔️ Iron Shortage", materialName: "Iron", modifier: 1.5 },
  { label: "🪵 Wood Surplus", materialName: "Wood", modifier: 0.7 },
  { label: "🔮 Magic Crystal Drought", materialName: "Magic Crystal", modifier: 2.0 },
  { label: "💎 Gem Flood", materialName: "Gem", modifier: 0.5 },
  { label: "🌿 Herb Shortage", materialName: "Herb", modifier: 1.8 },
  { label: "📜 Normalize All", materialName: "__ALL__", modifier: 1.0 },
];

export default function DMPanelClient({ materials: initialMaterials }: Props) {
  const supabase = createClient();
  const [materials, setMaterials] = useState(initialMaterials);
  const [saving, setSaving] = useState<string | null>(null);
  const [eventStatus, setEventStatus] = useState<string | null>(null);

  async function handleModifierChange(material: Material, newModifier: number) {
    setSaving(material.id);
    const { error } = await supabase
      .from("materials")
      .update({ modifier: newModifier })
      .eq("id", material.id);

    if (!error) {
      setMaterials((prev) =>
        prev.map((m) => (m.id === material.id ? { ...m, modifier: newModifier } : m))
      );
    }
    setSaving(null);
  }

  async function handlePresetEvent(preset: (typeof PRESET_EVENTS)[number]) {
    setEventStatus(null);
    if (preset.materialName === "__ALL__") {
      // Normalize all modifiers to 1.0
      const ids = materials.map((m) => m.id);
      const { error } = await supabase
        .from("materials")
        .update({ modifier: 1.0 })
        .in("id", ids);
      if (!error) {
        setMaterials((prev) => prev.map((m) => ({ ...m, modifier: 1.0 })));
        setEventStatus("All material modifiers normalized to ×1.0");
      }
    } else {
      const target = materials.find(
        (m) => m.name.toLowerCase() === preset.materialName.toLowerCase()
      );
      if (!target) {
        setEventStatus(`Material "${preset.materialName}" not found.`);
        return;
      }
      await handleModifierChange(target, preset.modifier);
      setEventStatus(
        `${preset.label} triggered! ${target.name} modifier set to ×${preset.modifier}`
      );
    }
  }

  async function handleBasePriceChange(material: Material, newBasePrice: number) {
    setSaving(material.id + "-bp");
    const { error } = await supabase
      .from("materials")
      .update({ base_price: newBasePrice })
      .eq("id", material.id);

    if (!error) {
      setMaterials((prev) =>
        prev.map((m) => (m.id === material.id ? { ...m, base_price: newBasePrice } : m))
      );
    }
    setSaving(null);
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">
          <span className="text-amber-400">DM</span> Control Panel
        </h1>
        <p className="text-slate-400 mt-1">
          Shape the economy — adjust material prices and trigger events.
        </p>
      </div>

      {/* Preset Events */}
      <div className="bg-white/5 border border-amber-400/20 rounded-xl p-6">
        <h2 className="text-xl font-semibold mb-4 text-amber-400">
          🎲 Quick Events
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {PRESET_EVENTS.map((event) => (
            <button
              key={event.label}
              onClick={() => handlePresetEvent(event)}
              className="bg-white/5 hover:bg-amber-500/20 border border-white/10 hover:border-amber-400/40 rounded-lg px-4 py-3 text-sm text-left transition-colors"
            >
              {event.label}
              {event.materialName !== "__ALL__" && (
                <span className="block text-xs text-slate-400 mt-1">
                  ×{event.modifier}
                </span>
              )}
            </button>
          ))}
        </div>
        {eventStatus && (
          <p className="text-sm text-amber-300 mt-4">{eventStatus}</p>
        )}
      </div>

      {/* Materials Table */}
      <div className="bg-white/5 border border-white/10 rounded-xl p-6">
        <h2 className="text-xl font-semibold mb-4">Material Controls</h2>
        {materials.length === 0 ? (
          <p className="text-slate-400">No materials found. Add some via the database.</p>
        ) : (
          <div className="space-y-4">
            {materials.map((mat) => {
              const effectivePrice = mat.base_price * mat.modifier;
              return (
                <div
                  key={mat.id}
                  className="border border-white/10 rounded-lg p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
                    <h3 className="font-semibold text-white text-lg">{mat.name}</h3>
                    <span className="text-yellow-400 font-bold">
                      Effective: {effectivePrice.toFixed(2)}g
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Base price */}
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">
                        Base Price (gold)
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={mat.base_price}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            if (!isNaN(val) && val > 0) {
                              setMaterials((prev) =>
                                prev.map((m) =>
                                  m.id === mat.id ? { ...m, base_price: val } : m
                                )
                              );
                            }
                          }}
                          onBlur={(e) => {
                            const val = parseFloat(e.target.value);
                            if (!isNaN(val) && val > 0) {
                              handleBasePriceChange(mat, val);
                            }
                          }}
                          className="w-28 bg-white/10 border border-white/20 rounded px-2 py-1 text-white text-sm focus:outline-none focus:ring-1 focus:ring-amber-400"
                        />
                        {saving === mat.id + "-bp" && (
                          <span className="text-xs text-slate-400">Saving…</span>
                        )}
                      </div>
                    </div>

                    {/* Modifier slider */}
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">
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
                        <span className="ml-2 text-xs">
                          {mat.modifier > 1
                            ? "📈 Shortage"
                            : mat.modifier < 1
                            ? "📉 Surplus"
                            : "⚖️ Normal"}
                        </span>
                      </label>
                      <div className="flex items-center gap-3">
                        <input
                          type="range"
                          min="0.1"
                          max="3.0"
                          step="0.05"
                          value={mat.modifier}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            setMaterials((prev) =>
                              prev.map((m) =>
                                m.id === mat.id ? { ...m, modifier: val } : m
                              )
                            );
                          }}
                          onMouseUp={(e) => {
                            const val = parseFloat(
                              (e.target as HTMLInputElement).value
                            );
                            handleModifierChange(mat, val);
                          }}
                          onTouchEnd={(e) => {
                            const val = parseFloat(
                              (e.target as HTMLInputElement).value
                            );
                            handleModifierChange(mat, val);
                          }}
                          className="flex-1 accent-amber-400"
                        />
                        <span className="text-sm w-10 text-right">
                          {saving === mat.id ? (
                            <span className="text-slate-400 text-xs">…</span>
                          ) : (
                            <span className="text-white">
                              {mat.modifier.toFixed(2)}
                            </span>
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
