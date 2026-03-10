type EmptyStateProps = {
  message: string;
  compact?: boolean;
};

export default function EmptyState({ message, compact = false }: EmptyStateProps) {
  if (compact) return <div className="px-4 py-3 text-sm text-slate-600">{message}</div>;
  return <div className="page-card text-sm text-slate-600">{message}</div>;
}
