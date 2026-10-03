import { Wordmark } from "@/components/wordmark";
import type { BingoItem } from "@/types/games";

export function BingoBoard({ items }: { items: BingoItem[] }) {
  // Findings arrive with PLGEO-45; until then every item is open.
  const found = 0;

  return (
    <aside
      aria-label="Bingo board"
      className="flex h-full w-[360px] shrink-0 flex-col overflow-y-auto border-l bg-surface"
    >
      <div className="flex flex-col gap-6 px-6 pt-6 pb-5">
        <Wordmark className="text-2xl leading-7 tracking-[-0.02em]" />
        <div className="flex flex-col gap-2.5">
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-semibold text-muted">Your bingo</span>
            <span className="text-sm font-bold">
              <span className="text-xl">{found}</span> / {items.length} found
            </span>
          </div>
          <div aria-hidden="true" className="flex gap-1.5">
            {items.map((item, index) => (
              <div
                key={item.id}
                className={`h-2 flex-1 rounded-full ${index < found ? "bg-primary" : "bg-border"}`}
              />
            ))}
          </div>
        </div>
      </div>

      <ol className="flex flex-col gap-2 px-4 pb-4">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex min-h-14 items-center gap-3 rounded-2xl border-[1.5px] bg-surface py-2 pr-4 pl-2.5"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold text-muted">
              {item.position}
            </span>
            <span className="flex-1 leading-[22px] font-semibold">
              {item.text}
            </span>
          </li>
        ))}
      </ol>
    </aside>
  );
}
