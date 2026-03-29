import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 text-white px-4">
      <div className="max-w-2xl w-full text-center space-y-8">
        <div>
          <h1 className="text-6xl font-bold tracking-tight mb-3">
            Guild<span className="text-purple-400">Ex</span>
          </h1>
          <p className="text-xl text-slate-300">
            A player-driven economy shaped by your Dungeon Master.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
          <div className="bg-white/5 border border-white/10 rounded-xl p-5">
            <div className="text-2xl mb-2">⚔️</div>
            <h3 className="font-semibold text-white mb-1">Craft &amp; Sell</h3>
            <p className="text-sm text-slate-400">
              Every player owns one unique product made from 3 raw materials.
              Set your price and list it on the marketplace.
            </p>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-xl p-5">
            <div className="text-2xl mb-2">🛒</div>
            <h3 className="font-semibold text-white mb-1">Live Marketplace</h3>
            <p className="text-sm text-slate-400">
              Browse listings from all players and buy what you need — prices
              update in real time as the economy shifts.
            </p>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-xl p-5">
            <div className="text-2xl mb-2">🎲</div>
            <h3 className="font-semibold text-white mb-1">DM Controls</h3>
            <p className="text-sm text-slate-400">
              The Dungeon Master triggers shortages and surpluses, directly
              affecting material costs and forcing players to adapt.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/auth/signup"
            className="bg-purple-600 hover:bg-purple-500 text-white font-semibold py-3 px-8 rounded-lg transition-colors"
          >
            Create Account
          </Link>
          <Link
            href="/auth/login"
            className="bg-white/10 hover:bg-white/20 text-white font-semibold py-3 px-8 rounded-lg transition-colors border border-white/20"
          >
            Sign In
          </Link>
        </div>
      </div>
    </main>
  );
}
