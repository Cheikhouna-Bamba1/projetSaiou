import Link from "next/link";
import type { ComponentProps } from "react";

const VARIANTS = {
  // Fond orange foncé : contraste AA avec le texte blanc (D-4).
  primary: "bg-brand-strong text-white hover:bg-ink",
  outline: "border border-ink text-ink hover:bg-ink hover:text-white",
  ghost: "text-ink hover:bg-surface",
} as const;

type Variant = keyof typeof VARIANTS;

export const buttonClass = (variant: Variant = "primary", className = "") =>
  `inline-flex min-h-11 items-center justify-center gap-2 px-5 text-sm font-medium uppercase tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-strong disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${className}`;

type ButtonProps = ComponentProps<"button"> & { variant?: Variant };

export function Button({
  variant,
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClass(variant, className)}
      {...props}
    />
  );
}

type ButtonLinkProps = ComponentProps<typeof Link> & { variant?: Variant };

export function ButtonLink({ variant, className, ...props }: ButtonLinkProps) {
  return <Link className={buttonClass(variant, className)} {...props} />;
}
