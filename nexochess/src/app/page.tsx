import Link from "next/link";
import { ArrowRight, Robot, UsersThree } from "@phosphor-icons/react/ssr";

export default function Home() {
  return (
    <div className="min-h-[100dvh] bg-background text-foreground">
      <div className="mx-auto w-full max-w-[1200px] px-6 py-10 md:px-10">
        <header className="flex items-center justify-between">
          <div className="flex items-baseline gap-3">
            <div className="text-sm font-medium tracking-tight text-muted">
              NexoChess
            </div>
          </div>
          <nav className="hidden items-center gap-2 md:flex">
            <Link
              href="/play"
              className="rounded-full border border-border bg-surface px-4 py-2 text-sm text-foreground transition hover:bg-black/[0.03] active:translate-y-px dark:hover:bg-white/[0.05]"
            >
              Play
            </Link>
          </nav>
        </header>

        <main className="mt-16 grid gap-12 md:mt-20 md:grid-cols-[1.2fr_0.8fr] md:gap-16">
          <section>
            <h1 className="text-4xl font-semibold tracking-tighter leading-[1.05] md:text-6xl">
              Minimal chess. Real opponents. Strong bots.
            </h1>
            <p className="mt-5 max-w-[65ch] text-base leading-relaxed text-muted">
              Play online with invite codes or usernames, or train against a
              Stockfish 18 bot. Built to stay fast, clean, and predictable.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/play/online"
                className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-foreground px-6 text-sm font-medium text-background transition hover:opacity-95 active:translate-y-px"
              >
                <UsersThree size={18} weight="bold" />
                Play online
                <ArrowRight
                  size={16}
                  className="transition-transform group-hover:translate-x-0.5"
                />
              </Link>
              <Link
                href="/play/bots"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-border bg-surface px-6 text-sm font-medium text-foreground transition hover:bg-black/[0.03] active:translate-y-px dark:hover:bg-white/[0.05]"
              >
                <Robot size={18} weight="bold" />
                Play bots
              </Link>
            </div>
          </section>

          <aside className="rounded-3xl border border-border bg-surface p-6 md:p-7">
            <div className="text-sm font-medium tracking-tight">Quick start</div>
            <div className="mt-3 space-y-3 text-sm text-muted">
              <p>
                Choose <span className="text-foreground">Play online</span> to
                create a room code or join by username.
              </p>
              <p>
                Choose <span className="text-foreground">Play bots</span> to set
                a strength level and start instantly.
              </p>
            </div>
            <div className="mt-6 border-t border-border pt-4 text-xs text-muted">
              powered by notfox development
            </div>
          </aside>
        </main>
      </div>
    </div>
  );
}
