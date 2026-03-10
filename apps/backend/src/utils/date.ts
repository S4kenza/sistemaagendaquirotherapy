// Date helpers
// Helpers simples de fechas (timezone guardada en DB como string)
export function toDate(value: string | Date) {
  return value instanceof Date ? value : new Date(value);
}

export function assertDateOrder(start: Date, end: Date) {
  if (end <= start) {
    const err: any = new Error("endAt must be greater than startAt");
    err.statusCode = 400;
    throw err;
  }
}