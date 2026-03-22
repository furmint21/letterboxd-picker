interface Props {
  total: number;
  label?: string;
}

export default function LoadProgress({ total, label }: Props) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-white/50">
      <div className="w-8 h-8 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
      <p className="text-sm">
        {label ?? `Loading ${total > 0 ? `${total} films` : 'watchlist'}…`}
      </p>
    </div>
  );
}
