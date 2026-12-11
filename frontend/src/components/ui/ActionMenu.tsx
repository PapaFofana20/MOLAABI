import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/utils/cn";
import { Icon } from "./Icon";

export interface ActionItem {
  label: string;
  icon: string;
  onClick: () => void;
  hidden?: boolean;
  divider?: boolean;
}

interface ActionMenuProps {
  items: ActionItem[];
  label?: string;
}

/** Menu d'actions contextuel (rendu en portail pour ne jamais être rogné par un tableau). */
export function ActionMenu({ items, label = "Actions" }: ActionMenuProps) {
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const close = () => setPos(null);

  useEffect(() => {
    if (!pos) return;
    // Le menu s'ouvre au clavier comme à la souris : le focus doit entrer
    // dans le menu, sinon Tab repart du bouton déclencheur.
    menuRef.current?.querySelector<HTMLElement>("button")?.focus();
    const onDown = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node) && !btnRef.current?.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [pos]);

  const toggle = () => {
    if (pos) return close();
    const r = btnRef.current?.getBoundingClientRect();
    if (r) {
      const menuHeight = items.length * 42 + 16;
      const top = r.bottom + menuHeight > window.innerHeight ? Math.max(8, r.top - menuHeight) : r.bottom + 6;
      setPos({ top, right: window.innerWidth - r.right });
    }
  };

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={toggle}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={!!pos}
        className="flex size-10 items-center justify-center rounded-full text-brown transition-colors hover:bg-champagne"
      >
        <Icon name="more_horiz" className="text-[22px]" />
      </button>
      {pos &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{ top: pos.top, right: pos.right }}
            className="fixed z-[110] w-56 animate-pop rounded-2xl border border-gold/35 bg-ivory p-2 font-admin shadow-lift"
          >
            {items
              .filter((i) => !i.hidden)
              .map((item) => (
                <div key={item.label}>
                  {item.divider && <div className="my-1.5 h-px bg-gold/30" />}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      close();
                      item.onClick();
                    }}
                    className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-semibold text-brown transition-colors hover:bg-champagne")}
                  >
                    <Icon name={item.icon} className="text-[19px] text-gold-deep" />
                    {item.label}
                  </button>
                </div>
              ))}
          </div>,
          document.body,
        )}
    </>
  );
}
