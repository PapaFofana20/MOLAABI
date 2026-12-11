import type { KeyboardEvent, ReactNode } from "react";
import { cn } from "@/utils/cn";

export interface Column<T> {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
  align?: "left" | "right";
  /** Masqué dans la vue « cartes » sur mobile */
  hideOnMobile?: boolean;
}

interface DataTableProps<T> {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  actions?: (row: T) => ReactNode;
  onRowClick?: (row: T) => void;
  caption: string;
}

/**
 * Tableau responsive : table classique dès `md`, cartes empilées sur mobile
 * (aucun défilement horizontal).
 *
 * Les lignes sont activables au clavier (Entrée / Espace) mais ne portent
 * volontairement PAS `role="button"` : ce rôle sur un `<tr>` supprimait la
 * sémantique de ligne/tableau pour les lecteurs d'écran, et imbriquait les
 * boutons d'action dans un contrôle interactif.
 */
export function DataTable<T>({ rows, columns, rowKey, actions, onRowClick, caption }: DataTableProps<T>) {
  const [first, ...rest] = columns;
  const clickable = !!onRowClick;

  const interaction = (row: T) => ({
    onClick: onRowClick ? () => onRowClick(row) : undefined,
    onKeyDown: clickable
      ? (e: KeyboardEvent<HTMLElement>) => {
          // Ne réagir qu'aux touches pressées sur la ligne elle-même : sinon
          // Entrée sur le menu d'actions ouvrait la page au lieu du menu.
          if (e.target !== e.currentTarget) return;
          if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
            e.preventDefault();
            onRowClick?.(row);
          }
        }
      : undefined,
    tabIndex: clickable ? 0 : undefined,
    "aria-label": clickable ? `${caption} : ${rowKey(row)} — appuyez sur Entrée pour ouvrir` : undefined,
  });

  return (
    <>
      {/* Desktop / tablette */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-gold/30 text-left text-[11px] font-bold uppercase tracking-[0.14em] text-brown/55">
              {columns.map((c) => (
                <th key={c.key} scope="col" className={cn("px-3 py-3 first:pl-1", c.align === "right" && "text-right", c.className)}>
                  {c.header}
                </th>
              ))}
              {actions && <th scope="col" className="w-12 px-3 py-3"><span className="sr-only">Actions</span></th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={rowKey(row)}
                {...interaction(row)}
                className={cn("border-b border-gold/15 last:border-0 transition-colors", clickable && "cursor-pointer hover:bg-champagne/50")}
              >
                {columns.map((c) => (
                  <td key={c.key} className={cn("px-3 py-3.5 align-middle first:pl-1", c.align === "right" && "text-right", c.className)}>
                    {c.cell(row)}
                  </td>
                ))}
                {actions && (
                  <td className="px-3 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                    {actions(row)}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile : cartes */}
      <ul className="space-y-3 md:hidden">
        {rows.map((row) => (
          <li
            key={rowKey(row)}
            {...interaction(row)}
            className={cn("rounded-3xl border border-gold/25 bg-champagne/35 p-4", clickable && "cursor-pointer active:bg-champagne/60")}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">{first.cell(row)}</div>
              {actions && <div onClick={(e) => e.stopPropagation()}>{actions(row)}</div>}
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-gold/20 pt-3">
              {rest
                .filter((c) => !c.hideOnMobile)
                .map((c) => (
                  <div key={c.key} className="min-w-0">
                    <dt className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-brown/50">{c.header}</dt>
                    <dd className="mt-0.5 text-[13px] font-medium text-brown">{c.cell(row)}</dd>
                  </div>
                ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}
