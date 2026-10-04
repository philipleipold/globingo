import { notFound } from "next/navigation";
import { GameScreen } from "@/components/game-screen";
import { Lobby } from "@/components/lobby";
import { ApiError, getGame } from "@/lib/api";

export default async function GamePage(props: PageProps<"/games/[gameId]">) {
  const { gameId } = await props.params;
  const game = await loadGame(gameId);

  if (game.status === "LOBBY") {
    return <Lobby gameId={game.id} code={game.code} players={game.players} />;
  }
  return (
    <GameScreen
      gameId={game.id}
      status={game.status}
      remainingMs={game.remainingMs}
      items={game.items}
      players={game.players}
    />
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
