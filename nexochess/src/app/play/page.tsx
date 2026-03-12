import Link from "next/link";
import { Robot, UsersThree } from "@phosphor-icons/react/ssr";

export default function PlayPage() {
  return (
    <div className="min-h-[100dvh] bg-background text-foreground">
      <div className="mx-auto w-full max-w-[1100px] px-6 py-10 md:px-10">
        <header className="flex items-center justify-between">
          <Link href="/" className="text-sm font-medium tracking-tight">
            NexoChess
          </Link>
          <div className="text-xs text-muted">powered by notfox development</div>
        </header>

        <main className="mt-12">
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
            Play
          </h1>
          <p className="mt-3 max-w-[65ch] text-sm leading-relaxed text-muted">
            Choose a mode. Online uses rooms with invite codes and optional
            username join. Bots run locally using Stockfish.
          </p>

          <div className="mt-10 grid gap-4 md:grid-cols-2">
            <Link
              href="/play/online"
              className="group rounded-3xl border border-border bg-surface p-6 transition hover:bg-black/[0.03] active:translate-y-px dark:hover:bg-white/[0.05]"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-border bg-background">
                  <UsersThree size={18} weight="bold" />
                </div>
                <div>
                  <div className="text-sm font-medium tracking-tight">
                    Play online
                  </div>
                  <div className="mt-0.5 text-xs text-muted">
                    Invite code or username
                  </div>
                </div>
              </div>
            </Link>

            <Link
              href="/play/bots"
              className="group rounded-3xl border border-border bg-surface p-6 transition hover:bg-black/[0.03] active:translate-y-px dark:hover:bg-white/[0.05]"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-border bg-background">
                  <Robot size={18} weight="bold" />
                </div>
                <div>
                  <div className="text-sm font-medium tracking-tight">
                    Play bots
                  </div>
                  <div className="mt-0.5 text-xs text-muted">
                    Stockfish 18 strength levels
                  </div>
                </div>
              </div>
            </Link>
          </div>

          <div className="mt-10">
            <Link
              href="/play/local"
              className="inline-flex h-10 items-center justify-center rounded-full border border-border bg-surface px-4 text-sm font-medium transition hover:bg-black/[0.03] active:translate-y-px dark:hover:bg-white/[0.05]"
            >
              Local board
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
}

