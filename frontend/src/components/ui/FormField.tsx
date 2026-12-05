import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "@/utils/cn";
import { Icon } from "./Icon";

type Variant = "public" | "admin";

const control = (variant: Variant, invalid?: boolean) =>
  cn(
    "w-full border bg-ivory text-brown transition-colors duration-200",
    "focus:border-gold-deep focus:outline-none focus:ring-1 focus:ring-gold-deep",
    "disabled:bg-champagne/60 disabled:text-brown/60",
    variant === "public" ? "rounded-none px-4 py-3.5 text-[15px]" : "rounded-2xl px-4 py-3 text-sm font-medium",
    invalid ? "border-brown ring-1 ring-brown" : "border-gold/55 hover:border-gold-deep/70",
  );

interface FieldProps {
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  variant?: Variant;
  htmlFor: string;
  className?: string;
  children: ReactNode;
}

export function Field({ label, error, hint, optional, variant = "public", htmlFor, className, children }: FieldProps) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label
        htmlFor={htmlFor}
        className={cn(
          "flex items-baseline justify-between text-brown",
          variant === "public" ? "text-[11px] font-medium uppercase tracking-[0.18em]" : "text-[13px] font-semibold",
        )}
      >
        <span>{label}</span>
        {optional && <span className="text-[11px] font-normal normal-case tracking-normal text-brown/55">Facultatif</span>}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-brown/60">{hint}</p>}
      {error && (
        <p id={`${htmlFor}-error`} role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-brown">
          <Icon name="error" filled className="text-[16px] text-gold-deep" />
          {error}
        </p>
      )}
    </div>
  );
}

interface BaseProps {
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  variant?: Variant;
  fieldClassName?: string;
}

export function TextInput({
  label,
  error,
  hint,
  optional,
  variant = "public",
  fieldClassName,
  className,
  id,
  ...rest
}: BaseProps & InputHTMLAttributes<HTMLInputElement>) {
  const auto = useId();
  const fieldId = id ?? auto;
  return (
    <Field label={label} error={error} hint={hint} optional={optional} variant={variant} htmlFor={fieldId} className={fieldClassName}>
      <input
        id={fieldId}
        aria-invalid={!!error}
        aria-describedby={error ? `${fieldId}-error` : undefined}
        className={cn(control(variant, !!error), className)}
        {...rest}
      />
    </Field>
  );
}

export function TextArea({
  label,
  error,
  hint,
  optional,
  variant = "public",
  fieldClassName,
  className,
  id,
  ...rest
}: BaseProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const auto = useId();
  const fieldId = id ?? auto;
  return (
    <Field label={label} error={error} hint={hint} optional={optional} variant={variant} htmlFor={fieldId} className={fieldClassName}>
      <textarea
        id={fieldId}
        aria-invalid={!!error}
        aria-describedby={error ? `${fieldId}-error` : undefined}
        className={cn(control(variant, !!error), "min-h-32 resize-y", variant === "admin" && "rounded-3xl", className)}
        {...rest}
      />
    </Field>
  );
}

export function SelectInput({
  label,
  error,
  hint,
  optional,
  variant = "public",
  fieldClassName,
  className,
  id,
  children,
  ...rest
}: BaseProps & SelectHTMLAttributes<HTMLSelectElement>) {
  const auto = useId();
  const fieldId = id ?? auto;
  return (
    <Field label={label} error={error} hint={hint} optional={optional} variant={variant} htmlFor={fieldId} className={fieldClassName}>
      <div className="relative">
        <select
          id={fieldId}
          aria-invalid={!!error}
          aria-describedby={error ? `${fieldId}-error` : undefined}
          className={cn(control(variant, !!error), "appearance-none pr-11", className)}
          {...rest}
        >
          {children}
        </select>
        <Icon name="expand_more" className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-gold-deep" />
      </div>
    </Field>
  );
}
