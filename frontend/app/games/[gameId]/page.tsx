import { notFound } from "next/navigation";
import { BingoBoard } from "@/components/bingo-board";
import { ApiError, getGame } from "@/lib/api";

export default async function GamePage(props: PageProps<"/games/[gameId]">) {
  const { gameId } = await props.params;
  const game = await loadGame(gameId);

  return (
    <div className="flex h-dvh">
      {/* Map and Street View fill this area from PLGEO-35 on. */}
      <main className="flex-1 bg-map" />
      <BingoBoard items={game.items} />
    </div>
  );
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
