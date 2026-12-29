import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps } from "react";
import { FaSpinner } from "react-icons/fa";

const variants = {
  primary: "bg-primary text-on-primary hover:brightness-90",
  accent: "bg-secondary text-on-secondary hover:brightness-95",
  outline:
    "border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container",
  ghost: "text-primary-ink hover:bg-primary-fixed",
  danger: "bg-error text-on-error hover:brightness-90",
};

const sizes = {
  sm: "min-h-9 px-3.5 text-sm",
  md: "min-h-11 px-5 text-sm",
  lg: "min-h-12 px-7 text-base",
};

type Style = { variant?: keyof typeof variants; size?: keyof typeof sizes };

const classes = ({ variant = "primary", size = "md" }: Style, extra = "") =>
  `inline-flex items-center justify-center gap-2 rounded-control font-semibold transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-55 ${variants[variant]} ${sizes[size]} ${extra}`;

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  Style & { loading?: boolean };

export function Button({
  variant,
  size,
  loading,
  className,
  children,
  disabled,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={classes({ variant, size }, className)}
      {...props}
    >
      {loading && <FaSpinner className="animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function LinkButton({
  variant,
  size,
  className,
  ...props
}: ComponentProps<typeof Link> & Style & { className?: string }) {
  return <Link className={classes({ variant, size }, className)} {...props} />;
}
