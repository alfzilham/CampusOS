export type ChangelogCategory = { name: string; items: string[] };
export type ChangelogEntry = {
  version: string;
  slug: string;
  title: string;
  date: string | null;
  categories: ChangelogCategory[];
};

const labels: Record<string, string> = {
  Added: "Ditambahkan", Changed: "Diubah", Fixed: "Diperbaiki",
  Security: "Keamanan", Deprecated: "Didepresiasi", Removed: "Dihapus",
};

function plainText(value: string) {
  return value.replace(/`([^`]+)`/g, "$1").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*\*([^*]+)\*\*/g, "$1").trim();
}

export function parseChangelog(markdown: string): ChangelogEntry[] {
  const entries: ChangelogEntry[] = [];
  let entry: ChangelogEntry | undefined;
  let category: ChangelogCategory | undefined;
  for (const line of markdown.split(/\r?\n/)) {
    const heading = line.match(/^## \[(Unreleased|\d+\.\d+\.\d+)\](?: - (\d{4}-\d{2}-\d{2}))?/);
    if (heading) {
      entry = {
        version: heading[1], slug: heading[1] === "Unreleased" ? "unreleased" : heading[1],
        title: heading[1] === "Unreleased" ? "Dalam pengembangan" : `Rilis ${heading[1]}`,
        date: heading[2] ?? null, categories: [],
      };
      entries.push(entry);
      category = undefined;
      continue;
    }
    const subsection = line.match(/^### (.+?)\s*$/);
    if (entry && subsection) {
      const rawName = subsection[1];
      category = { name: labels[rawName] ?? rawName, items: [] };
      entry.categories.push(category);
      continue;
    }
    const item = line.match(/^[-*] (.+)$/);
    if (entry && category && item) category.items.push(plainText(item[1]));
  }
  return entries.filter((item) => item.categories.some((group) => group.items.length));
}
