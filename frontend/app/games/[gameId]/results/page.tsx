import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Ranking, type RankingEntry } from "@/components/ranking";
import { ApiError, getGame, getReview } from "@/lib/api";
import type { Player, ReviewItem } from "@/types/games";

export default async function ResultsPage(props: PageProps<"/games/[gameId]/results">) {
  const { gameId } = await props.params;
  const game = await loadGame(gameId);
  // Results only exist once the review is complete; the review page sends running games back to the game.
  if (game.status !== "FINISHED") redirect(`/games/${gameId}/review`);

  const items = await getReview(gameId);
  const ranking = rank(game.players, items);

  return (
    <main className="flex flex-1 flex-col gap-6 px-4 pt-16 pb-6 md:m-auto md:w-full md:max-w-[520px] md:flex-none md:rounded-3xl md:border md:bg-surface md:p-8">
      <Ranking gameId={gameId} entries={ranking} itemCount={items.length} />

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

// Best first; players with the same count keep their join order.
// Only findings the others accepted count; the backend decides which those are.
function rank(players: Player[], items: ReviewItem[]): RankingEntry[] {
  const findings = items.flatMap((item) => item.findings).filter((finding) => finding.accepted);
  return players
    .map((player) => ({
      id: player.id,
      name: player.name,
      found: findings.filter((finding) => finding.playerId === player.id).length,
    }))
    .sort((a, b) => b.found - a.found);
}

async function loadGame(gameId: string) {
  try {
    return await getGame(gameId);
  } catch (error) {
    // 400: malformed id, 404: unknown game
    if (error instanceof ApiError && (error.status === 400 || error.status === 404)) {
      notFound();
    }
    throw error;
  }
}
