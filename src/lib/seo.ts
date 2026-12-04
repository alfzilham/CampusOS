import type { Metadata } from "next";

export function siteMetadataBase(value = process.env.BETTER_AUTH_URL): URL {
  return new URL(value || "http://localhost:3000");
}

export function siteUrl(path: string, value = process.env.BETTER_AUTH_URL): string {
  return new URL(path, siteMetadataBase(value)).toString();
}

export function canonicalMetadata(path: string): Pick<Metadata, "alternates"> {
  return { alternates: { canonical: path } };
}
