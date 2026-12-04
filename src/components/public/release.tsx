export const anchorFor = (name: string) => name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");

export function SourceNote() {
  return <p className="text-caption text-muted">Sumber: <a className="underline" href="https://github.com/alfzilham/CampusOS/blob/main/CHANGELOG.md">CHANGELOG.md</a></p>;
}
