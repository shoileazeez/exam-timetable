import { LayoutGrid, Table2 } from "lucide-react";
import { cn } from "@/lib/utils";

const OPTIONS = [
  { id: "table", label: "Table", icon: Table2 },
  { id: "grid", label: "Grid", icon: LayoutGrid },
];

/** Table / calendar grid switch, shared by the public timetable and the revision workspace. */
export default function ViewToggle({ value, onChange, label = "Choose timetable view" }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex rounded-[4px] border border-input bg-card p-0.5"
    >
      {OPTIONS.map((option) => {
        const Icon = option.icon;
        const active = value === option.id;
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => onChange(option.id)}
            aria-pressed={active}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-[3px] px-2.5 text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon aria-hidden="true" strokeWidth={1.8} className="h-3.5 w-3.5" />
            {option.label}
          </button>
        );
      })}
    </div>
  );
}