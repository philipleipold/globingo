import { notFound } from "next/navigation";
import { BingoBoard } from "@/components/bingo-board";
import { GameMap } from "@/components/game-map";
import { ApiError, getGame } from "@/lib/api";

export default async function GamePage(props: PageProps<"/games/[gameId]">) {
  const { gameId } = await props.params;
  const game = await loadGame(gameId);

  return (
    <div className="flex h-dvh flex-col bg-map md:flex-row">
      <main className="min-h-0 flex-1">
        <GameMap gameId={game.id} items={game.items} />
      </main>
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
