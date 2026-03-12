import Link from "next/link";
import { ArrowLeft, UsersThree } from "@phosphor-icons/react/ssr";
import { OnlineLobby } from "@/components/online/OnlineLobby";

export default function OnlineLobbyPage() {
  return (
    <div className="min-h-[100dvh] bg-background text-foreground">
      <div className="mx-auto w-full max-w-[1100px] px-6 py-10 md:px-10">
        <header className="flex items-center justify-between">
          <Link
            href="/play"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-sm transition hover:bg-black/[0.03] active:translate-y-px dark:hover:bg-white/[0.05]"
          >
            <ArrowLeft size={16} weight="bold" />
            Back
          </Link>
          <div className="flex items-center gap-2 text-xs text-muted">
            <UsersThree size={14} weight="bold" />
            Online
          </div>
        </header>

        <main className="mt-10">
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
            Play online
          </h1>
          <p className="mt-3 max-w-[65ch] text-sm leading-relaxed text-muted">
            Create a room to get an invite code, or join a room by code or
            username.
          </p>

          <div className="mt-10">
            <OnlineLobby />
          </div>

          <footer className="mt-12 text-xs text-muted">
            powered by notfox development
          </footer>
        </main>
      </div>
    </div>
  );
}

