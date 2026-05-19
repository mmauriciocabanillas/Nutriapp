import { HTMLAttributes } from "react";
import { cx } from "@/lib/utils";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  glow?: boolean;
}

export function Card({ glow, className, children, ...props }: CardProps) {
  return (
    <div
      className={cx(
        "rounded-2xl bg-white p-4 text-[var(--color-text-primary)] border border-[var(--color-surface-3)] shadow-[0_8px_22px_rgba(22,41,32,0.04)]",
        glow && "border-[#d9f1e2] shadow-[0_10px_24px_rgba(61,187,110,0.10)]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cx(
        "flex items-center justify-between mb-3",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardTitle({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cx("text-sm font-semibold text-[var(--color-text-primary)]", className)}
      {...props}
    >
      {children}
    </h3>
  );
}
