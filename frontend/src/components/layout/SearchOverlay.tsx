import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import { productFrame } from "@/components/products/productFrame";
import { Icon } from "@/components/ui/Icon";
import { useProducts } from "@/hooks/useProducts";
import { effectivePrice, productSelectors } from "@/services/productService";
import { ROUTES } from "@/utils/constants";
import { formatCurrency } from "@/utils/formatCurrency";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { lockBodyScroll, unlockBodyScroll } from "@/utils/helpers";

interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
}

export function SearchOverlay({ open, onClose }: SearchOverlayProps) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const focusTimer = useRef<number | null>(null);
  const navigate = useNavigate();
  const { published, categories } = useProducts();

  useFocusTrap(open, panelRef, onClose);

  // `onClose` est volontairement ABSENT des dépendances : le parent le passe en
  // fonction inline, donc tout rendu du parent relançait cet effet et vidait le
  // champ de recherche pendant la frappe. Le verrou de scroll suit `open`.
  useEffect(() => {
    if (!open) return;
    setQuery("");
    focusTimer.current = window.setTimeout(() => inputRef.current?.focus(), 50);
    lockBodyScroll();
    return () => {
      if (focusTimer.current !== null) window.clearTimeout(focusTimer.current);
      focusTimer.current = null;
      unlockBodyScroll();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const results = useMemo(
    () => (query.trim().length > 1 ? productSelectors.filter(published, { query }).slice(0, 4) : []),
    [published, query],
  );

  if (!open) return null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    navigate(`${ROUTES.shop}${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ""}`);
    onClose();
  };

  return createPortal(
    <div ref={panelRef} className="fixed inset-0 z-[95]" role="dialog" aria-modal="true" aria-label="Recherche" tabIndex={-1}>
      <div className="absolute inset-0 animate-fade-in bg-brown/55 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div className="relative max-h-[90vh] animate-pop overflow-y-auto bg-ivory shadow-lift">
        <form onSubmit={submit} className="mx-auto flex max-w-[1000px] items-center gap-4 px-5 py-6 sm:px-8 sm:py-8">
          <Icon name="search" className="text-[28px] text-gold-deep" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un parfum, un encens…"
            aria-label="Rechercher"
            className="min-w-0 flex-1 border-0 bg-transparent font-serif text-2xl text-brown outline-none placeholder:text-brown/40 sm:text-4xl focus-visible:outline-none"
          />
          <button type="button" onClick={onClose} aria-label="Fermer la recherche" className="flex size-11 items-center justify-center text-brown hover:text-gold-deep">
            <Icon name="close" className="text-[26px]" />
          </button>
        </form>
        <div className="mx-auto max-w-[1000px] border-t border-gold/30 px-5 pb-8 pt-6 sm:px-8">
          {results.length > 0 ? (
            <ul className="grid gap-3 sm:grid-cols-2">
              {results.map((p) => (
                <li key={p.id}>
                  <Link
                    to={ROUTES.product(p.slug)}
                    onClick={onClose}
                    className="flex items-center gap-4 border border-transparent p-2 transition-colors hover:border-gold/50 hover:bg-champagne/50"
                  >
                    {p.images[0] && <img src={p.images[0]} alt="" className={`size-16 object-cover ${productFrame}`} />}
                    <span>
                      <span className="block font-serif text-xl text-brown">{p.name}</span>
                      <span className="text-sm text-gold-deep">{formatCurrency(effectivePrice(p))}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : query.trim().length > 1 ? (
            <p className="text-sm text-brown/70">Aucun résultat pour « {query} ». Essayez « oud », « rose » ou « encens ».</p>
          ) : (
            <div>
              <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.25em] text-gold-deep">Suggestions</p>
              <div className="flex flex-wrap gap-2">
                {categories.map((c) => (
                  <Link
                    key={c.id}
                    to={`${ROUTES.shop}?categorie=${c.id}`}
                    onClick={onClose}
                    className="border border-gold/60 px-4 py-2 text-sm text-brown transition-colors hover:bg-brown hover:text-ivory"
                  >
                    {c.name}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
