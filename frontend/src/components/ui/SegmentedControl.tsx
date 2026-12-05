import { cn } from "@/utils/cn";

interface Option<T extends string> {
  id: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}

/** Sélecteur segmenté en pilule (admin) — actif en or profond. */
export function SegmentedControl<T extends string>({ options, value, onChange, label }: SegmentedControlProps<T>) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex rounded-full bg-champagne/70 p-1">
      {options.map((o) => (
        <button
          key={o.id}
          role="tab"
          aria-selected={o.id === value}
          type="button"
          onClick={() => onChange(o.id)}
          className={cn(
            "rounded-full px-4 py-2 text-xs font-semibold transition-colors",
            o.id === value ? "bg-gold-deep text-ivory shadow-soft" : "text-brown/70 hover:text-brown",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
