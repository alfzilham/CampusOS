import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { getProtectedResourceMetadata, API_RESOURCE_SCOPES, OAUTH_SUPPORTED_SCOPES } from "../src/server/oauth-scopes";

const openApi = readFileSync(resolve(process.cwd(), "docs/openapi.yaml"), "utf8");

describe("OAuth scope source consistency", () => {
  it("advertises every resource scope in protected-resource metadata", () => {
    const metadata = getProtectedResourceMetadata("https://campusos.example.edu");
    expect(metadata.scopes_supported).toEqual(API_RESOURCE_SCOPES);
    expect(metadata.authorization_servers).toEqual(["https://campusos.example.edu/api/v1/auth"]);
  });

  it("keeps OpenAPI resource and OAuth scope lists synchronized", () => {
    const resourceBlock = openApi.match(/^x-campusos-api-scopes:\r?\n((?:  - [^\r\n]+\r?\n)+)/m)?.[1] ?? "";
    const resourceScopes = Array.from(resourceBlock.matchAll(/^  - ([\w:]+)$/gm), (match) => match[1]);
    expect(resourceScopes).toEqual(API_RESOURCE_SCOPES);

    const oauthBlock = openApi.match(/^          scopes:\r?\n((?:            [\w:]+: [^\r\n]+\r?\n)+)/m)?.[1] ?? "";
    const oauthScopes = Array.from(oauthBlock.matchAll(/^            ([\w:]+):/gm), (match) => match[1]);
    expect(oauthScopes).toEqual(OAUTH_SUPPORTED_SCOPES);

    const scopeExample = openApi.match(/name: scope,.*example: "([^"]+)"/)?.[1];
    expect(scopeExample?.split(" ")).toEqual(OAUTH_SUPPORTED_SCOPES);
  });
});
