import { cx } from "@/lib/cx";

/** Onglets accessibles (rôle tablist), en pilules : l'onglet actif est une bulle verte douce. */
export function Tabs<T extends string>({ tabs, value, onChange, label }: { tabs: { id: T; label: string; count?: number }[]; value: T; onChange: (id: T) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="scrollbar-thin -mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
      <div className="inline-flex gap-1 rounded-full border border-line bg-subtle p-1">
        {tabs.map((tab) => {
          const on = value === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => onChange(tab.id)}
              className={cx(
                "ui-tab inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold transition",
                on ? "bg-white text-green-strong shadow-soft ring-1 ring-line" : "text-muted hover:bg-white/70 hover:text-ink",
              )}
            >
              {tab.label}
              {tab.count !== undefined && (
                <span className={cx("num rounded-full px-1.5 text-xs", on ? "bg-green-soft text-green-strong" : "bg-white text-muted")}>{tab.count}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
