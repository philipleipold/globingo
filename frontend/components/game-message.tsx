import type { ReactNode } from "react";

export function GameMessage(props: {
  title: string;
  text: string;
  children: ReactNode;
}) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-6 text-center">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-3xl font-bold">{props.title}</h1>
        <p className="text-muted">{props.text}</p>
      </div>
      {props.children}
    </main>
  );
}
