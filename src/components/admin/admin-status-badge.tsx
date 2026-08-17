export function AdminStatusBadge({ value }: { value: string | null | undefined }) {
  const label = (value || "NOT_SUBMITTED").replaceAll("_", " ");
  return <span className={`status-pill ${String(value || "not-submitted").toLowerCase().replaceAll("_", "-")}`}>{label}</span>;
}
