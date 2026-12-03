// Shared bits for the changelog list and version detail (P04/P05).
import { FlaskConical, Star } from "lucide-react";
import { releases, type Release } from "../../lib/fixtures";
import { Badge } from "../ui/display";

export const releaseCategories = ["Ditambahkan", "Diubah", "Diperbaiki", "Aksesibilitas"] as const;
export const anchorFor = (name: string) => name.toLowerCase();

/** Latest = newest stable release by published date (not by comparing version strings). */
export const latestVersion = [...releases].filter((r) => !r.prerelease).sort((a, b) => +b.publishedAt - +a.publishedAt)[0]?.version;

export function ReleaseBadges({ r }: { r: Release }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      {r.version === latestVersion && <Badge tone="success" icon={<Star aria-hidden className="size-3.5" />}>Latest</Badge>}
      {r.prerelease && <Badge tone="warning" icon={<FlaskConical aria-hidden className="size-3.5" />}>Prerelease</Badge>}
    </span>
  );
}

export function SourceNote() {
  return <p className="text-caption text-muted">Sumber: GitHub Releases (belum terhubung)</p>;
}
