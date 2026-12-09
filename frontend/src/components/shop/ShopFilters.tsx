import { COLLECTION_OPTIONS, PRICE_RANGES } from "@/components/shop/shopConfig";
import type { ShopFilterState } from "@/hooks/useShopFilters";
import type { Category } from "@/types/product";
import { cn } from "@/utils/cn";

interface ShopFiltersProps {
  state: ShopFilterState;
  categories: Category[];
  counts: Record<string, number>;
  total: number;
  onChange: (patch: Partial<Record<"categorie" | "collection" | "prix", string>>) => void;
  onReset: () => void;
  hasActive: boolean;
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-b border-gold/30 pb-7">
      <legend className="mb-4 text-[11px] font-medium uppercase tracking-[0.26em] text-gold-deep">{title}</legend>
      <ul className="space-y-1">{children}</ul>
    </fieldset>
  );
}

function Option({ active, onClick, label, count }: { active: boolean; onClick: () => void; label: string; count?: number }) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        className={cn(
          "group flex w-full items-center justify-between gap-3 py-2 text-left text-[15px] transition-colors",
          active ? "text-brown" : "text-brown/70 hover:text-brown",
        )}
      >
        <span className="flex items-center gap-3">
          <span className={cn("flex size-4 items-center justify-center rounded-full border", active ? "border-gold-deep" : "border-gold/70 group-hover:border-gold-deep")}>
            {active && <span className="size-2 rounded-full bg-gold-deep" />}
          </span>
          <span className={active ? "font-medium" : ""}>{label}</span>
        </span>
        {count !== undefined && <span className="text-xs tabular-nums text-brown/50">{count}</span>}
      </button>
    </li>
  );
}

export function ShopFilters({ state, categories, counts, total, onChange, onReset, hasActive }: ShopFiltersProps) {
  const visibleCategories = categories.filter((c) => (counts[c.id] ?? 0) > 0);

  return (
    <div className="space-y-7">
      <Group title="Catégories">
        <Option active={state.categoryIds.length === 0} onClick={() => onChange({ categorie: "all" })} label="Toutes" count={total} />
        {visibleCategories.map((c) => (
          <Option key={c.id} active={state.categoryIds.includes(c.id)} onClick={() => onChange({ categorie: c.id })} label={c.name} count={counts[c.id] ?? 0} />
        ))}
      </Group>
      <Group title="Collection">
        {COLLECTION_OPTIONS.map((option) => (
          <Option
            key={option.id}
            active={state.collection === option.id}
            onClick={() => onChange({ collection: option.id })}
            label={option.label}
          />
        ))}
      </Group>
      <Group title="Prix">
        {PRICE_RANGES.map((range) => (
          <Option
            key={range.id}
            active={state.price === range.id}
            onClick={() => onChange({ prix: range.id })}
            label={range.label}
          />
        ))}
      </Group>
      {hasActive && (
        <button type="button" onClick={onReset} className="text-xs font-medium uppercase tracking-[0.18em] text-gold-deep underline underline-offset-4 hover:text-brown">
          Réinitialiser les filtres
        </button>
      )}
    </div>
  );
}
