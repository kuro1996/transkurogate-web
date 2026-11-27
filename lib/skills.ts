import skillsData from "../data/skills.json";

export type CatalogSkill = {
  slug: string;
  name: string;
  description: string;
  category: string;
};

let cached: CatalogSkill[] | null = null;

export function loadCatalog(): CatalogSkill[] {
  if (cached) return cached;
  // Static import (bundled at build time) — works with `output: "export"`,
  // where node:fs is unavailable in the browser.
  const raw = skillsData as {
    count: number;
    skills: CatalogSkill[];
  };
  cached = raw.skills;
  return cached;
}

export function searchCatalog(query: string, page: number, perPage = 50) {
  const all = loadCatalog();
  const q = query.trim().toLowerCase();
  const filtered = q
    ? all.filter((s) =>
        `${s.slug} ${s.name} ${s.description} ${s.category}`
          .toLowerCase()
          .includes(q),
      )
    : all;
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const safePage = Math.min(Math.max(1, page), totalPages);
  return {
    total: filtered.length,
    page: safePage,
    totalPages,
    items: filtered.slice((safePage - 1) * perPage, safePage * perPage),
  };
}
