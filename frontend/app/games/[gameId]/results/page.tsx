import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ApiError, getGame, getReview } from "@/lib/api";

export default async function ResultsPage(props: PageProps<"/games/[gameId]/results">) {
  const { gameId } = await props.params;
  const status = await loadStatus(gameId);
  // Results only exist once the review is complete; the review page sends running games back to the game.
  if (status !== "FINISHED") redirect(`/games/${gameId}/review`);

  const items = await getReview(gameId);
  // ponytail: counts items with any finding, which is the player's own result while games have one player.
  const found = items.filter((item) => item.findings.length > 0).length;

  return (
    <main className="flex flex-1 flex-col gap-6 px-4 pt-16 pb-6 md:m-auto md:w-full md:max-w-[520px] md:flex-none md:rounded-3xl md:border md:bg-surface md:p-8">
      <div className="flex flex-col items-center gap-1 text-center">
        <span className="text-xs font-bold tracking-[0.08em] text-muted uppercase">Game over</span>
        <h1 className="font-display text-[64px] leading-[68px] font-extrabold tracking-[-0.03em] md:text-7xl md:leading-[76px]">
          <span className="text-primary">{found}</span> / {items.length}
        </h1>
        <span className="font-semibold text-muted md:text-[17px] md:leading-6">items found</span>
      </div>

      <ol className="flex flex-col gap-1 rounded-3xl border bg-surface p-2 md:rounded-none md:border-0 md:bg-transparent md:p-0">
        {items.map((item) => {
          const isFound = item.findings.length > 0;
          return (
            <li
              key={item.id}
              className={`flex min-h-12 items-center gap-3 rounded-2xl px-3 md:min-h-11 md:rounded-xl ${isFound ? "bg-primary-soft" : ""}`}
            >
              {isFound ? (
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </span>
              ) : (
                <span aria-hidden="true" className="size-7 shrink-0 rounded-full border-2 border-dashed border-muted" />
              )}
              <span className="flex-1 leading-[22px] font-semibold">{item.text}</span>
              <span className="text-[13px] font-semibold text-muted">{isFound ? "Found" : "Not found"}</span>
            </li>
          );
        })}
      </ol>

      {/* Mobile stacks "Play again" on top; desktop puts it on the right. */}
      <div className="mt-auto flex flex-col-reverse gap-3 md:mt-0 md:grid md:grid-cols-2">
        <Link
          href={`/games/${gameId}/review`}
          className="flex h-13 items-center justify-center rounded-full border-[1.5px] bg-surface font-semibold hover:bg-surface-muted"
        >
          Review findings
        </Link>
        <Link
          href="/"
          className="flex h-14 items-center justify-center rounded-full bg-primary text-[17px] font-bold text-on-primary hover:bg-primary-hover md:h-13 md:text-base"
        >
          Play again
        </Link>
      </div>
    </main>
  );
}

async function loadStatus(gameId: string) {
  try {
    return (await getGame(gameId)).status;
  } catch (error) {
    // 400: malformed id, 404: unknown game
    if (error instanceof ApiError && (error.status === 400 || error.status === 404)) {
      notFound();
    }
    throw error;
  }
}
