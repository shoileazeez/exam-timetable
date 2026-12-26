import { memo } from "react";
import { Check, Minus } from "lucide-react";
import { buildPermissionMatrix } from "@/lib/permission-matrix";
import { cn } from "@/lib/utils";

function Mark({ allowed, className }) {
  return allowed ? (
    <Check
      aria-label="Allowed"
      strokeWidth={2}
      className={cn("h-4 w-4 text-status-published", className)}
    />
  ) : (
    <Minus
      aria-label="Not available"
      strokeWidth={2}
      className={cn("h-4 w-4 text-muted-foreground/60", className)}
    />
  );
}

/**
 * Read-only capability matrix; the signed-in user's role column is highlighted.
 * Rows come from a per-role cache and the component is memoised so re-renders
 * of the page never rebuild the 50-cell grid.
 */
function PermissionMatrix({ role }) {
  const { columns, rows } = buildPermissionMatrix(role);

  return (
    <div className="overflow-hidden rounded-md border border-portal-rule bg-card">
      <div data-view="table" className="hidden md:block">
        <table className="w-full table-fixed border-collapse text-left align-middle text-[12px]">
          <caption className="sr-only">
            What each role can access. Your role is highlighted.
          </caption>
          <colgroup>
            <col />
            {columns.map((column) => (
              <col key={column.id} className="w-[15%]" />
            ))}
          </colgroup>
          <thead>
            <tr className="border-b border-portal-rule bg-secondary/60">
              <th
                scope="col"
                className="px-3 py-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground"
              >
                Capability
              </th>
              {columns.map((column) => (
                <th
                  key={column.id}
                  scope="col"
                  className={cn(
                    "px-1.5 py-2.5 text-center text-[9.5px] font-semibold uppercase leading-tight tracking-[0.04em]",
                    column.current ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  <span
                    className={
                      column.current
                        ? "rounded-[3px] bg-portal-accent-soft px-1.5 py-0.5 text-portal-accent"
                        : undefined
                    }
                  >
                    {column.label}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-portal-rule/60 last:border-b-0">
                <th
                  scope="row"
                  className="px-3 py-2.5 text-[12px] font-normal leading-snug text-foreground"
                >
                  {row.label}
                </th>
                {row.cells.map((cell) => (
                  <td
                    key={cell.roleId}
                    className={cn(
                      "px-1.5 py-2.5 text-center",
                      cell.current ? "bg-portal-accent-soft/50" : undefined,
                    )}
                  >
                    <Mark allowed={cell.allowed} className="mx-auto" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul data-view="cards" className="divide-y divide-portal-rule/60 md:hidden">
        {rows.map((row) => (
          <li key={row.id} className="px-3.5 py-3">
            <p className="text-[12.5px] font-medium leading-snug text-foreground">{row.label}</p>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {row.cells.map((cell) => (
                <li
                  key={cell.roleId}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-[3px] border px-1.5 py-0.5 text-[10.5px]",
                    cell.current
                      ? "border-portal-accent/40 bg-portal-accent-soft text-portal-accent"
                      : "border-portal-rule text-muted-foreground",
                    !cell.allowed && "opacity-60",
                  )}
                >
                  <Mark allowed={cell.allowed} className="h-3 w-3" />
                  {cell.roleLabel}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default memo(PermissionMatrix);