import Link from "next/link";
import { notFound } from "next/navigation";
import { GameMessage } from "@/components/game-message";
import { JoinForm } from "@/components/join-form";
import { Wordmark } from "@/components/wordmark";
import { ApiError, getGame } from "@/lib/api";

export default async function JoinPage(props: PageProps<"/games/[gameId]/join">) {
  const { gameId } = await props.params;
  const game = await loadGame(gameId);

  if (game.status !== "LOBBY") {
    return (
      <GameMessage title="This game has already started" text="You can only join before the host starts. Start a new one instead.">
        <Link
          href="/"
          className="flex h-12 items-center rounded-full bg-primary px-6 font-bold text-on-primary hover:bg-primary-hover"
        >
          New game
        </Link>
      </GameMessage>
    );
  }

  const host = game.players.find((player) => player.isHost);
  return (
    <main className="flex flex-1 flex-col px-4 pt-14 pb-6 sm:items-center sm:justify-center sm:p-12">
      <div className="flex w-full max-w-[480px] flex-1 flex-col gap-6 sm:flex-none sm:gap-8">
        <div className="flex flex-col gap-2 sm:gap-3 sm:text-center">
          <Wordmark className="text-[28px] leading-8 tracking-[-0.02em] sm:text-[32px] sm:leading-9" />
          <h1 className="font-display text-3xl font-bold sm:text-4xl">
            Join game <span className="tracking-[0.08em] text-primary">{game.code}</span>
          </h1>
          {host && (
            <p className="text-muted sm:text-[17px] sm:leading-[26px]">
              {host.name} invited you. {game.players.length} {game.players.length === 1 ? "player is" : "players are"} in.
            </p>
          )}
        </div>
        <JoinForm gameId={game.id} />
      </div>
    </main>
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
