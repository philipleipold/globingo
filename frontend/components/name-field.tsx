// Same limit as the backend.
const MAX_NAME = 20;

// The player's name, shown to the others in lobby, review and results.
export function NameField(props: { value: string; onChange: (value: string) => void }) {
  return (
    <section className="flex min-h-15 items-center gap-3 rounded-3xl border bg-surface py-2 pr-2 pl-4 sm:pl-6">
      <label htmlFor="player-name" className="shrink-0 font-bold">
        Your name
      </label>
      <input
        id="player-name"
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
        placeholder="Shown to other players"
        maxLength={MAX_NAME}
        autoComplete="nickname"
        className="h-11 min-w-0 flex-1 rounded-2xl border-[1.5px] bg-background px-3.5 font-medium outline-none placeholder:text-muted/80 focus:border-primary"
      />
    </section>
  );
}
