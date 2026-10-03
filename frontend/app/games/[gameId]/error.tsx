"use client"; // Error boundaries must be Client Components

import { GameMessage } from "@/components/game-message";

export default function GameError({ retry }: { retry: () => void }) {
  return (
    <GameMessage
      title="Could not load the game"
      text="The server is not reachable right now."
    >
      <button
        type="button"
        onClick={() => retry()}
        className="flex h-12 items-center rounded-full bg-primary px-6 font-bold text-on-primary hover:bg-primary-hover"
      >
        Try again
      </button>
    </GameMessage>
  );
}
