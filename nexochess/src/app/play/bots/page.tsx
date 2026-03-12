import Link from "next/link";
import { ArrowLeft, Robot } from "@phosphor-icons/react/ssr";
import { BotGame } from "@/components/game/BotGame";

export default function BotsPage() {
  return (
    <div className="min-h-[100dvh] bg-background text-foreground">
      <div className="mx-auto w-full max-w-[1200px] px-6 py-10 md:px-10">
        <header className="flex items-center justify-between">
          <Link
            href="/play"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-sm transition hover:bg-black/[0.03] active:translate-y-px dark:hover:bg-white/[0.05]"
          >
            <ArrowLeft size={16} weight="bold" />
            Back
          </Link>
          <div className="flex items-center gap-2 text-xs text-muted">
            <Robot size={14} weight="bold" />
            Stockfish
          </div>
        </header>

        <main className="mt-10">
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
            Play bots
          </h1>
          <p className="mt-3 max-w-[65ch] text-sm leading-relaxed text-muted">
            Bot strength is configured with UCI options. Moves are generated in a
            Web Worker using Stockfish 18.
          </p>

          <div className="mt-10">
            <BotGame />
          </div>

          <footer className="mt-12 text-xs text-muted">
            powered by notfox development
          </footer>
        </main>
      </div>
    </div>
  );
}

