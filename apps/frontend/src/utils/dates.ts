// Date utils
export function toLocalInputValue(iso: string) {
  // Para <input type="datetime-local"> (sin zona)
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function fromLocalInputToISO(localValue: string) {
  // "2026-02-20T10:30" -> ISO con zona local
  const d = new Date(localValue);
  return d.toISOString();
}

export function fmtDateTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString();
}

export function fmtDateOnly(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function fmtTimeOnly(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function dateKeyFromDate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function dateKeyFromIso(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return dateKeyFromDate(d);
}

export function dayTitleFromDateKey(key: string) {
  const d = new Date(`${key}T00:00:00`);
  return d.toLocaleDateString(undefined, {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
  });
}

export function groupByDay<T>(items: T[], getISO: (t: T) => string) {
  const map = new Map<string, T[]>();
  for (const it of items) {
    const d = new Date(getISO(it));
    const key = d.toLocaleDateString();
    const arr = map.get(key) ?? [];
    arr.push(it);
    map.set(key, arr);
  }
  return Array.from(map.entries());
}
