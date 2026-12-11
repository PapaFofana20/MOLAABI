import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { cn } from "@/utils/cn";
import { Icon } from "./Icon";

/**
 * Menu déroulant personnalisé, aligné sur l'identité de la maison.
 *
 * Un `<select>` natif ne peut pas être stylé au-delà du champ lui-même : la
 * liste ouverte est dessinée par le système d'exploitation, d'où l'impression
 * de menu « sans âme ». Ce composant conserve une sémantique accessible
 * complète (combobox/listbox, navigation clavier, ARIA) mais rend la liste
 * lui-même, ce qui permet de la soigner.
 */

export interface SelectOption {
  value: string;
  label: string;
  /** Texte secondaire discret, affiché sous le libellé (ex. quartiers desservis). */
  description?: string;
  /** Texte secondaire court, aligné à droite du libellé (ex. tarif). */
  hint?: string;
  /** Regroupement visuel (ex. « Zones de livraison »). */
  group?: string;
  disabled?: boolean;
}

type Variant = "public" | "admin";

interface SelectProps {
  label?: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  variant?: Variant;
  id?: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  /** Classe du conteneur externe (grille). */
  fieldClassName?: string;
  /** Classe appliquée au bouton déclencheur. */
  className?: string;
  /** Affiche une icône de recherche au-dessus de la liste. */
  searchable?: boolean;
  ariaLabel?: string;
}

/** Bourreau d'espace insécable : neutralise le « collé » de `toLocaleString`. */
const inlineCompact = (text: string) => text.replace(/[\u202f\u00a0]/g, " ");

export function Select({
  label,
  error,
  hint,
  optional,
  variant = "public",
  id,
  name,
  value,
  onChange,
  options,
  placeholder = "Sélectionner…",
  disabled,
  fieldClassName,
  className,
  searchable,
  ariaLabel,
}: SelectProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const listId = `${fieldId}-listbox`;

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [query, setQuery] = useState("");

  const rootRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);

  const selected = options.find((option) => option.value === value);

  const filtered = useMemo(() => {
    if (!searchable || !query.trim()) return options;
    const q = query.trim().toLowerCase();
    return options.filter(
      (option) => option.label.toLowerCase().includes(q) || (option.hint ?? "").toLowerCase().includes(q),
    );
  }, [options, query, searchable]);

  // Fermer au clic extérieur et à Échap.
  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // À l'ouverture : positionner sur l'élément courant, ou le premier disponible.
  useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }
    const current = filtered.findIndex((option) => option.value === value);
    setActiveIndex(current >= 0 ? current : filtered.findIndex((option) => !option.disabled));
    // Le panneau doit recevoir le focus, sinon les flèches et Entrée ne sont
    // jamais interceptés : au clavier, on pouvait ouvrir la liste sans pouvoir
    // y choisir une valeur (cas de la zone de livraison, obligatoire).
    const timer = setTimeout(() => {
      if (searchable) searchRef.current?.focus();
      else panelRef.current?.focus();
    }, 0);
    return () => clearTimeout(timer);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Garde l'option active visible dans la liste défilante. */
  useEffect(() => {
    if (!open || activeIndex < 0) return;
    const node = listRef.current?.children[activeIndex] as HTMLElement | undefined;
    node?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, open]);

  const commit = useCallback(
    (option: SelectOption) => {
      if (option.disabled) return;
      onChange(option.value);
      setOpen(false);
      buttonRef.current?.focus();
    },
    [onChange],
  );

  const move = (delta: number) => {
    if (!filtered.length) return;
    setActiveIndex((prev) => {
      let next = prev;
      for (let step = 0; step < filtered.length; step += 1) {
        next = (next + delta + filtered.length) % filtered.length;
        if (!filtered[next].disabled) return next;
      }
      return prev;
    });
  };

  const onButtonKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp":
      case "Enter":
      case " ":
        event.preventDefault();
        setOpen(true);
        break;
      default:
        break;
    }
  };

  const onListKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        move(1);
        break;
      case "ArrowUp":
        event.preventDefault();
        move(-1);
        break;
      case "Home":
        event.preventDefault();
        setActiveIndex(filtered.findIndex((option) => !option.disabled));
        break;
      case "End":
        event.preventDefault();
        setActiveIndex(filtered.length - 1);
        break;
      case "Enter":
      case " ": {
        event.preventDefault();
        const option = filtered[activeIndex];
        if (option) commit(option);
        break;
      }
      case "Escape":
        event.preventDefault();
        setOpen(false);
        buttonRef.current?.focus();
        break;
      case "Tab":
        // Le panneau porte le focus : sans restitution explicite, la fermeture
        // le renvoyait sur le document et la tabulation repartait de zéro.
        buttonRef.current?.focus();
        setOpen(false);
        break;
      default:
        break;
    }
  };

  // En-têtes de groupe : on rend une <li> non interactive par titre.
  const rendered: ReactNode[] = [];
  let lastGroup: string | undefined;
  filtered.forEach((option, index) => {
    if (option.group && option.group !== lastGroup) {
      rendered.push(
        <li key={`group-${option.group}`} role="presentation" className="select-group-label">
          {option.group}
        </li>,
      );
      lastGroup = option.group;
    }
    rendered.push(
      <li
        key={option.value}
        id={`${listId}-opt-${index}`}
        role="option"
        aria-selected={option.value === value}
        aria-disabled={option.disabled || undefined}
        data-active={index === activeIndex || undefined}
        onMouseEnter={() => !option.disabled && setActiveIndex(index)}
        onMouseDown={(event) => {
          // Évite la perte de focus du bouton avant la sélection.
          event.preventDefault();
        }}
        onClick={() => commit(option)}
        className={cn(
          "select-option",
          option.disabled && "select-option--disabled",
          option.value === value && "select-option--selected",
        )}
      >
        <span className="min-w-0 flex-1">
          <span className="block">{option.label}</span>
          {option.description && (
            <span className="select-option-description">{option.description}</span>
          )}
        </span>
        {option.hint && <span className="select-option-hint">{inlineCompact(option.hint)}</span>}
        {option.value === value && <Icon name="check" className="select-option-check" weight={400} />}
      </li>,
    );
  });

  return (
    <div className={cn("flex flex-col gap-2", fieldClassName)}>
      {label && (
        <label
          htmlFor={fieldId}
          className={cn(
            "flex items-baseline justify-between text-brown",
            variant === "public" ? "text-[11px] font-medium uppercase tracking-[0.18em]" : "text-[13px] font-semibold",
          )}
        >
          <span>{label}</span>
          {optional && <span className="text-[11px] font-normal normal-case tracking-normal text-brown/55">Facultatif</span>}
        </label>
      )}

      <div ref={rootRef} className="relative">
        <button
          ref={buttonRef}
          id={fieldId}
          type="button"
          name={name}
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={open && activeIndex >= 0 ? `${listId}-opt-${activeIndex}` : undefined}
          aria-label={ariaLabel ?? (!label ? placeholder : undefined)}
          aria-invalid={!!error}
          aria-describedby={error ? `${fieldId}-error` : undefined}
          disabled={disabled}
          onClick={() => setOpen((prev) => !prev)}
          onKeyDown={onButtonKeyDown}
          className={cn(
            "select-trigger",
            variant === "admin" ? "select-trigger--admin" : "select-trigger--public",
            error && "select-trigger--invalid",
            className,
          )}
        >
          <span className={cn("min-w-0 flex-1 truncate text-left", !selected && "text-brown/45")}>
            {selected ? selected.label : placeholder}
          </span>
          <Icon name="expand_more" className={cn("select-chevron", open && "select-chevron--open")} />
        </button>

        {open && (
          <div
            ref={panelRef}
            className="select-panel"
            onKeyDown={onListKeyDown}
            // Le panneau reçoit le focus à l'ouverture (voir effet ci-dessus) :
            // c'est lui qui intercepte les flèches, Entrée, Échap et Tab.
            tabIndex={-1}
          >
            {searchable && (
              <div className="select-search">
                <Icon name="search" className="text-[18px] text-gold-deep" />
                <input
                  ref={searchRef}
                  type="text"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setActiveIndex(0);
                  }}
                  onKeyDown={(event) => {
                    // La barre d'espace est une saisie normale dans le champ de
                    // recherche : la traiter comme « valider » fermait la liste
                    // au premier mot composé.
                    if (event.key === " ") return;
                    onListKeyDown(event);
                  }}
                  placeholder="Rechercher…"
                  aria-label="Rechercher dans la liste"
                  className="w-full bg-transparent text-[16px] text-brown outline-none placeholder:text-brown/40 lg:text-sm"
                />
              </div>
            )}

            <ul ref={listRef} id={listId} role="listbox" aria-label={label ?? ariaLabel} className="select-list">
              {rendered.length ? (
                rendered
              ) : (
                <li role="presentation" className="select-empty">
                  Aucun résultat
                </li>
              )}
            </ul>
          </div>
        )}
      </div>

      {hint && !error && <p className="text-xs text-brown/60">{hint}</p>}
      {error && (
        <p id={`${fieldId}-error`} role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-brown">
          <Icon name="error" filled className="text-[16px] text-gold-deep" />
          {error}
        </p>
      )}
    </div>
  );
}
