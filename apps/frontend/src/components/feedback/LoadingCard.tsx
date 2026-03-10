type LoadingCardProps = {
  label?: string;
};

export default function LoadingCard({ label = "Cargando..." }: LoadingCardProps) {
  return <div className="page-card">{label}</div>;
}
