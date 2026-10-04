"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { createGame, startGame } from "@/lib/api";
import { savePlayerToken } from "@/lib/player";

const MAX_ITEMS = 10;
const DEFAULT_ITEMS = 5;
// Same limits as the backend.
const MAX_MINUTES = 120;
const DEFAULT_MINUTES = "10";
const MAX_NAME = 20;

// Stable ids keep focus and input state on the right row when one is removed.
type Item = { id: number; text: string };

export function StartForm() {
  const router = useRouter();
  const nextId = useRef(DEFAULT_ITEMS);
  const [name, setName] = useState("");
  const [items, setItems] = useState<Item[]>(() =>
    Array.from({ length: DEFAULT_ITEMS }, (_, id) => ({ id, text: "" })),
  );
  const [addedId, setAddedId] = useState<number | null>(null);
  const [timerOn, setTimerOn] = useState(false);
  const [minutes, setMinutes] = useState(DEFAULT_MINUTES);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmed = items.map((item) => item.text.trim());
  const filled = trimmed.filter(Boolean).length;
  const hasDuplicates =
    new Set(trimmed.filter(Boolean).map((item) => item.toLowerCase())).size <
    filled;
  const itemsReady = filled === items.length && !hasDuplicates;
  const roundMinutes = Number(minutes);
  const timerInvalid =
    timerOn &&
    !(Number.isInteger(roundMinutes) && roundMinutes >= 1 && roundMinutes <= MAX_MINUTES);
  const trimmedName = name.trim();
  const ready = trimmedName !== "" && itemsReady && !timerInvalid;

  function setText(id: number, text: string) {
    setItems(items.map((item) => (item.id === id ? { ...item, text } : item)));
  }

  function addItem() {
    const id = nextId.current++;
    setItems([...items, { id, text: "" }]);
    setAddedId(id);
  }

  function removeItem(id: number) {
    setItems(items.filter((item) => item.id !== id));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!ready || submitting) return;

    setSubmitting(true);
    setError(null);
    try {
      const { gameId, playerToken } = await createGame(
        trimmedName,
        trimmed,
        timerOn ? roundMinutes : null,
      );
      savePlayerToken(gameId, playerToken);
      // No lobby page yet: the host starts the game right away.
      await startGame(gameId, playerToken);
      router.push(`/games/${gameId}`);
    } catch {
      setError("Could not start the game. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-1 flex-col gap-6 sm:flex-none sm:gap-8"
    >
      <section className="flex min-h-15 items-center gap-3 rounded-3xl border bg-surface py-2 pr-2 pl-4 sm:pl-6">
        <label htmlFor="player-name" className="shrink-0 font-bold">
          Your name
        </label>
        <input
          id="player-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Shown to other players"
          maxLength={MAX_NAME}
          autoComplete="nickname"
          className="h-11 min-w-0 flex-1 rounded-2xl border-[1.5px] bg-background px-3.5 font-medium outline-none placeholder:text-muted/80 focus:border-primary"
        />
      </section>

      <section className="flex flex-col gap-3 rounded-3xl border bg-surface p-4 sm:gap-4 sm:p-6">
        <div className="flex items-baseline justify-between px-1 sm:px-0">
          <h2 className="text-lg font-bold sm:text-xl">Things to find</h2>
          <span className="text-sm font-semibold text-muted">
            {filled} / {items.length}
          </span>
        </div>

        <div className="flex flex-col gap-2">
          {items.map((item, index) => (
            <div
              key={item.id}
              className="flex h-13 items-center gap-2.5 rounded-2xl border-[1.5px] bg-background pr-1 pl-2 focus-within:border-primary sm:gap-3 sm:pr-1.5"
            >
              <label
                htmlFor={`item-${index + 1}`}
                className="flex size-[30px] shrink-0 items-center justify-center rounded-full border-[1.5px] bg-surface text-[13px] font-bold text-muted sm:size-8 sm:text-sm"
              >
                {index + 1}
              </label>
              <input
                id={`item-${index + 1}`}
                value={item.text}
                onChange={(event) => setText(item.id, event.target.value)}
                autoFocus={item.id === addedId}
                placeholder="Something to spot"
                aria-label={`Item ${index + 1}`}
                maxLength={60}
                autoComplete="off"
                className="h-full min-w-0 flex-1 bg-transparent font-medium outline-none placeholder:text-muted/80"
              />
              {items.length > 1 && (
                <button
                  type="button"
                  aria-label={`Remove item ${index + 1}`}
                  onClick={() => removeItem(item.id)}
                  className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted sm:size-10"
                >
                  <Icon>
                    <path d="M18 6 6 18M6 6l12 12" />
                  </Icon>
                </button>
              )}
            </div>
          ))}
          {items.length < MAX_ITEMS && (
            <button
              type="button"
              onClick={addItem}
              className="flex h-13 items-center gap-2.5 rounded-2xl border-[1.5px] border-dashed pl-2 font-semibold text-muted hover:border-primary hover:text-primary sm:gap-3"
            >
              <span className="flex size-[30px] shrink-0 items-center justify-center sm:size-8">
                <Icon>
                  <path d="M12 5v14M5 12h14" />
                </Icon>
              </span>
              Add item
            </button>
          )}
        </div>
      </section>

      <section className="flex min-h-15 items-center gap-3 rounded-3xl border bg-surface py-2 pr-2 pl-4 sm:pl-6">
        <label className="flex min-h-11 flex-1 items-center gap-3 font-bold">
          <input
            type="checkbox"
            checked={timerOn}
            onChange={(event) => setTimerOn(event.target.checked)}
            className="size-5 accent-primary"
          />
          Time limit
        </label>
        {timerOn && (
          <label className="flex h-11 items-center gap-1.5 rounded-2xl border-[1.5px] bg-background pr-3.5 pl-2 focus-within:border-primary">
            <input
              inputMode="numeric"
              maxLength={3}
              autoComplete="off"
              value={minutes}
              onChange={(event) => setMinutes(event.target.value)}
              aria-label="Time limit in minutes"
              className="w-12 bg-transparent text-right font-semibold outline-none"
            />
            <span className="text-sm font-semibold text-muted">min</span>
          </label>
        )}
      </section>

      <div className="mt-auto flex flex-col gap-3 sm:mt-0">
        <button
          type="submit"
          disabled={!ready || submitting}
          className="flex h-14 items-center justify-center gap-2.5 rounded-full bg-primary text-[17px] font-bold text-on-primary hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-primary"
        >
          {submitting ? "Starting…" : "Start game"}
          {ready && !submitting && (
            <Icon size={20} strokeWidth={2.5}>
              <path d="M5 12h14M12 5l7 7-7 7" />
            </Icon>
          )}
        </button>
        <Hint
          error={error}
          nameMissing={trimmedName === ""}
          hasDuplicates={hasDuplicates}
          itemsReady={itemsReady}
          timerInvalid={timerInvalid}
          count={items.length}
        />
      </div>
    </form>
  );
}

function Hint(props: {
  error: string | null;
  nameMissing: boolean;
  hasDuplicates: boolean;
  itemsReady: boolean;
  timerInvalid: boolean;
  count: number;
}) {
  const text = props.error
    ? props.error
    : props.nameMissing
      ? "Enter your name to start."
      : props.hasDuplicates
        ? "Each item can only be used once."
        : !props.itemsReady
          ? props.count === 1
            ? "Fill in the item to start."
            : `Fill in all ${props.count} items to start.`
          : props.timerInvalid
            ? `Choose a time limit of 1 to ${MAX_MINUTES} minutes.`
            : null;
  if (!text) return null;

  return (
    <p
      role={props.error ? "alert" : undefined}
      className="text-center text-sm text-muted"
    >
      {text}
    </p>
  );
}

function Icon(props: {
  size?: number;
  strokeWidth?: number;
  children: ReactNode;
}) {
  return (
    <svg
      width={props.size ?? 18}
      height={props.size ?? 18}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={props.strokeWidth ?? 2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {props.children}
    </svg>
  );
}
