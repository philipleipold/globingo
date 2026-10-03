export function Wordmark({ className }: { className: string }) {
  return (
    <span className={`font-display font-extrabold ${className}`}>
      Geo<span className="text-primary">Bingo</span>
    </span>
  );
}
