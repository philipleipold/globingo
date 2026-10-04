import { notFound, redirect } from "next/navigation";
import { ReviewScreen } from "@/components/review-screen";
import { ApiError, getGame, getReview } from "@/lib/api";

export default async function ReviewPage(props: PageProps<"/games/[gameId]/review">) {
  const { gameId } = await props.params;
  const items = await loadReview(gameId);
  // After the review, since loading the review saves an expired round.
  const game = await getGame(gameId);
  const host = game.players.find((player) => player.isHost);

  return (
    <ReviewScreen
      gameId={gameId}
      items={items}
      status={game.status}
      step={game.reviewStep}
      hostId={host?.id ?? null}
    />
  );
}

async function loadReview(gameId: string) {
  try {
    return await getReview(gameId);
  } catch (error) {
    // 400: malformed id, 404: unknown game
    if (error instanceof ApiError && (error.status === 400 || error.status === 404)) {
      notFound();
    }
    // The round is still running.
    if (error instanceof ApiError && error.code === "GAME_NOT_IN_REVIEW") {
      redirect(`/games/${gameId}`);
    }
    throw error;
  }
}
