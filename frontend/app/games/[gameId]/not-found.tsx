import Link from "next/link";
import { GameMessage } from "@/components/game-message";

export default function GameNotFound() {
  return (
    <GameMessage
      title="Game not found"
      text="This game does not exist. Start a new one instead."
    >
      <Link
        href="/"
        className="flex h-12 items-center rounded-full bg-primary px-6 font-bold text-on-primary hover:bg-primary-hover"
      >
        New game
      </Link>
    </GameMessage>
  );
}
