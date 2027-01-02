/**
 * Permission matrix data for the Profile and Access page. The rows and per-role
 * cells are computed once per signed-in role and cached, so re-renders of the
 * page (navigation, theme change, sign-out state) reuse the same objects.
 */
import { CAPABILITIES } from "./access-rules";
import { ROLES } from "./roles";

const cache = new Map();

export function buildPermissionMatrix(role = null) {
  const key = role ?? "";
  if (cache.has(key)) return cache.get(key);

  const columns = ROLES.map((item) => ({
    id: item.id,
    label: item.label,
    current: item.id === role,
  }));

  const rows = CAPABILITIES.map((capability) => ({
    id: capability.id,
    label: capability.label,
    cells: columns.map((column) => ({
      roleId: column.id,
      roleLabel: column.label,
      current: column.current,
      allowed: capability.roles.includes(column.id),
    })),
  }));

  const matrix = { columns, rows };
  cache.set(key, matrix);
  return matrix;
}

/** Clears the cache (tests only). */
export function clearPermissionMatrixCache() {
  cache.clear();
}