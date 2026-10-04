import type { BingoItem } from "@/types/games";

// Lists the open items; picking one saves the current Street View as a finding.
export function FindingPicker(props: {
  items: BingoItem[];
  saving: boolean;
  error: string | null;
  onPick: (item: BingoItem) => void;
  onClose: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-label="What did you find?"
      className="flex w-full flex-col gap-1 rounded-3xl border bg-surface p-2 shadow-panel md:w-[360px]"
    >
      <div className="flex items-center justify-between py-2 pr-2 pl-3">
        <h2 className="text-lg leading-[26px] font-bold">What did you find?</h2>
        <button
          type="button"
          aria-label="Close"
          onClick={props.onClose}
          className="flex size-10 items-center justify-center rounded-full text-muted hover:bg-surface-muted"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>
      {props.items.map((item) => (
        <button
          key={item.id}
          type="button"
          disabled={props.saving}
          onClick={() => props.onPick(item)}
          className="flex h-13 items-center gap-3 rounded-2xl px-3 text-left font-semibold hover:bg-surface-muted disabled:opacity-60"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-[13px] font-bold text-muted">
            {item.position}
          </span>
          {item.text}
        </button>
      ))}
      {props.error && (
        <p role="alert" className="px-3 pt-2 text-sm font-semibold">
          {props.error}
        </p>
      )}
      <p className="px-3 pt-2 pb-2.5 text-[13px] leading-[18px] text-muted">
        Saves your current Street View position and angle.
      </p>
    </div>
  );
}
