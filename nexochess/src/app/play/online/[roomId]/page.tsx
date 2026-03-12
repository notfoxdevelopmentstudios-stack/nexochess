import Link from "next/link";
import { ArrowLeft } from "@phosphor-icons/react/ssr";
import { OnlineGame } from "@/components/online/OnlineGame";

export default async function OnlineRoomPage(props: {
  params: Promise<{ roomId: string }>;
}) {
  const { roomId } = await props.params;
  return (
    <div className="min-h-[100dvh] bg-background text-foreground">
      <div className="mx-auto w-full max-w-[1200px] px-6 py-10 md:px-10">
        <header className="flex items-center justify-between">
          <Link
            href="/play/online"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-sm transition hover:bg-black/[0.03] active:translate-y-px dark:hover:bg-white/[0.05]"
          >
            <ArrowLeft size={16} weight="bold" />
            Lobby
          </Link>
          <div className="text-xs text-muted">
            Room <span className="font-mono text-foreground">{roomId}</span>
          </div>
        </header>

        <main className="mt-10">
          <OnlineGame roomId={roomId} />
        </main>
      </div>
    </div>
  );
}

