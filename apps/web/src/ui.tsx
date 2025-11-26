import React from "react";

type ClassValue = string | false | null | undefined;
const cn = (...values: ClassValue[]) => values.filter(Boolean).join(" ");

type DivProps = React.HTMLAttributes<HTMLDivElement>;
type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "outline" };
type InputProps = React.InputHTMLAttributes<HTMLInputElement>;
type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export function Card({ className, ...props }: DivProps) {
  return <div {...props} className={cn("card", className)} />;
}

export function CardHeader({ className, ...props }: DivProps) {
  return <div {...props} className={cn("card__header", className)} />;
}

export function CardTitle({ className, ...props }: DivProps) {
  return <div {...props} className={cn("card__title", className)} />;
}

export function CardDescription({ className, ...props }: DivProps) {
  return <div {...props} className={cn("card__description", className)} />;
}

export function CardContent({ className, ...props }: DivProps) {
  return <div {...props} className={cn("card__content", className)} />;
}

export function CardFooter({ className, ...props }: DivProps) {
  return <div {...props} className={cn("card__footer", className)} />;
}

export function Button({ className, variant = "primary", ...props }: ButtonProps) {
  return <button {...props} className={cn("button", `button--${variant}`, className)} />;
}

export function Input({ className, ...props }: InputProps) {
  return <input {...props} className={cn("input", className)} />;
}

export function Textarea({ className, ...props }: TextareaProps) {
  return <textarea {...props} className={cn("input", "input--textarea", className)} />;
}

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label {...props} className={cn("label", className)} />;
}

export function Badge({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return <span {...props} className={cn("badge", className)} />;
}

export function Pill({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return <span {...props} className={cn("pill", className)} />;
}

export function Toggle({
  className,
  label,
  ...rest
}: React.InputHTMLAttributes<HTMLInputElement> & { label?: React.ReactNode }) {
  return (
    <label className={cn("toggle", className)}>
      <input type="checkbox" className="toggle__input" {...rest} />
      <span className="toggle__rail" aria-hidden />
      <span className="toggle__label">{label}</span>
    </label>
  );
}

export function Stat({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="stat">
      <div className="stat__label">{label}</div>
      <div className="stat__value">{value}</div>
      {hint ? <div className="stat__hint">{hint}</div> : null}
    </div>
  );
}
