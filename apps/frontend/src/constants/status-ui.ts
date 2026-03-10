export const REQUEST_STATUS_UI = {
  PENDING: {
    title: "Pendientes",
    sectionClass: "bg-amber-600",
  },
  APPROVED: {
    title: "Aprobados",
    sectionClass: "bg-emerald-700",
  },
  REJECTED: {
    title: "Rechazados",
    sectionClass: "bg-rose-700",
  },
} as const;

export const SLOT_CALENDAR_UI = {
  FREE: {
    chipClass: "border-emerald-200 bg-emerald-50 text-emerald-900",
    cardClass: "border-emerald-200 bg-emerald-50 text-emerald-900",
    label: "Libre",
  },
  PENDING: {
    chipClass: "border-amber-200 bg-amber-50 text-amber-900",
    cardClass: "border-amber-200 bg-amber-50 text-amber-900",
    label: "Pendiente",
  },
  TAKEN: {
    chipClass: "border-rose-200 bg-rose-50 text-rose-900",
    cardClass: "border-rose-200 bg-rose-50 text-rose-900",
    label: "Tomado",
  },
} as const;
