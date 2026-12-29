const tones = {
  success: "bg-success-container text-on-success-container",
  warning: "bg-warning-container text-on-warning-container",
  error: "bg-error-container text-on-error-container",
  info: "bg-info-container text-on-info-container",
  neutral: "bg-surface-container-high text-on-surface-variant",
};

export type Tone = keyof typeof tones;

/** Every status word in the app gets its colour from here. */
const statusTones: Record<string, Tone> = {
  active: "success",
  available: "success",
  confirmed: "success",
  approved: "success",
  paid: "success",
  published: "success",
  resolved: "success",
  completed: "success",
  pending: "warning",
  "pending payment": "warning",
  "pending balance": "warning",
  "pending verification": "warning",
  "payment proof submitted": "warning",
  outstanding: "warning",
  reserved: "warning",
  maintenance: "warning",
  medium: "warning",
  "in progress": "info",
  scheduled: "info",
  occupied: "info",
  full: "info",
  rejected: "error",
  expired: "error",
  cancelled: "error",
  suspended: "error",
  high: "error",
  urgent: "error",
};

export default function Badge({ children, tone }: { children: string; tone?: Tone }) {
  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        tones[tone ?? statusTones[children.toLowerCase()] ?? "neutral"]
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {children}
    </span>
  );
}
