/**
 * Joins truthy CSS class strings cleanly without extra dependencies.
 */
export const cn = (...classes) => classes.filter(Boolean).join(' ');
