import nextEnv from "@next/env";
import { PrismaPg } from "@prisma/adapter-pg";
import { randomUUID } from "node:crypto";
import { PrismaClient } from "../src/generated/prisma/client";
import { getApiResource, serverEnvSchema } from "../src/server/env-schema";
import { API_RESOURCE_SCOPES, OAUTH_SUPPORTED_SCOPES } from "../src/server/oauth-scopes";

if (process.argv.includes("--help") || process.argv.includes("-h")) {
  console.info("Usage: npm run auth:provision-mobile [-- --help]\nProvisions the configured CampusOS native OAuth client. Requires an explicit database and redirect URI.");
  process.exit(0);
}

const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());

const env = serverEnvSchema.parse(process.env);
const checkOnly = process.argv.slice(2).length === 1 && process.argv[2] === "--check";
if (process.argv.slice(2).length > 0 && !checkOnly) throw new Error("The only supported option is --check.");
const mobileRedirectUri = env.CAMPUSOS_MOBILE_REDIRECT_URI;
if (env.CAMPUSOS_DEMO_MODE || !env.DATABASE_URL || !mobileRedirectUri) {
  throw new Error("Set CAMPUSOS_DEMO_MODE=false, DATABASE_URL, and CAMPUSOS_MOBILE_REDIRECT_URI before provisioning the mobile client.");
}
const redirectUri: string = mobileRedirectUri;
const expectedRedirectUri = "com.campusos.app:/oauth2redirect";
if (redirectUri !== expectedRedirectUri) throw new Error(`CAMPUSOS_MOBILE_REDIRECT_URI must be ${expectedRedirectUri}.`);

const redirect = new URL(redirectUri);
const validHttps = redirect.protocol === "https:";
const validNativeScheme = /^[a-z][a-z0-9+.-]*\.[a-z0-9+.-]+:\/[^\s]*$/i.test(redirectUri);
if (!validHttps && !validNativeScheme) {
  throw new Error("The mobile redirect URI must be HTTPS or a reverse-domain native URI such as com.example.app:/oauth/callback.");
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: env.DATABASE_URL, max: 2 }) });
const resourceId = getApiResource(env.BETTER_AUTH_URL);
const scopes = OAUTH_SUPPORTED_SCOPES;

async function checkClient() {
  const client = await prisma.oauthClient.findUnique({
    where: { clientId: env.CAMPUSOS_MOBILE_CLIENT_ID },
    select: { clientId: true, scopes: true, redirectUris: true, tokenEndpointAuthMethod: true, applicationType: true, grantTypes: true, responseTypes: true, requirePKCE: true, disabled: true },
  });
  const resource = await prisma.oauthResource.findUnique({ where: { identifier: resourceId }, select: { id: true } });
  const link = resource ? await prisma.oauthClientResource.findUnique({
    where: { clientId_resourceId: { clientId: env.CAMPUSOS_MOBILE_CLIENT_ID, resourceId: resource.id } },
    select: { clientId: true },
  }) : null;
  const scopesMatch = client && [...client.scopes].sort().join("\n") === [...scopes].sort().join("\n");
  const valid = client
    && client.tokenEndpointAuthMethod === "none"
    && client.applicationType === "native"
    && client.requirePKCE
    && !client.disabled
    && client.redirectUris.length === 1
    && client.redirectUris[0] === expectedRedirectUri
    && client.grantTypes.includes("authorization_code")
    && client.grantTypes.includes("refresh_token")
    && client.responseTypes.includes("code")
    && scopesMatch
    && resource
    && link;
  if (!valid) throw new Error("Mobile OAuth client check failed: client configuration, PKCE, redirect URI, scopes, or API resource link is missing or incorrect.");
  console.info(client.clientId);
}

async function main() {
  if (checkOnly) {
    await checkClient();
    return;
  }
  await prisma.oauthResource.upsert({
    where: { identifier: resourceId },
    update: { name: "CampusOS API", allowedScopes: API_RESOURCE_SCOPES, accessTokenTtl: 600, refreshTokenTtl: 2_592_000 },
    create: { id: randomUUID(), identifier: resourceId, name: "CampusOS API", allowedScopes: API_RESOURCE_SCOPES, accessTokenTtl: 600, refreshTokenTtl: 2_592_000 },
  });

  await prisma.oauthClient.upsert({
    where: { clientId: env.CAMPUSOS_MOBILE_CLIENT_ID },
    update: {
      name: "CampusOS Mobile",
      scopes,
      redirectUris: [redirectUri],
      tokenEndpointAuthMethod: "none",
      applicationType: "native",
      grantTypes: ["authorization_code", "refresh_token"],
      responseTypes: ["code"],
      requirePKCE: true,
      disabled: false,
    },
    create: {
      id: randomUUID(),
      clientId: env.CAMPUSOS_MOBILE_CLIENT_ID,
      name: "CampusOS Mobile",
      scopes,
      clientCredentialsScopes: [],
      contacts: [],
      redirectUris: [redirectUri],
      postLogoutRedirectUris: [],
      tokenEndpointAuthMethod: "none",
      applicationType: "native",
      grantTypes: ["authorization_code", "refresh_token"],
      responseTypes: ["code"],
      requirePKCE: true,
      disabled: false,
    },
  });

  await prisma.oauthClientResource.upsert({
    where: { clientId_resourceId: { clientId: env.CAMPUSOS_MOBILE_CLIENT_ID, resourceId } },
    update: {},
    create: { id: randomUUID(), clientId: env.CAMPUSOS_MOBILE_CLIENT_ID, resourceId },
  });

  console.info(`Provisioned public OAuth client ${env.CAMPUSOS_MOBILE_CLIENT_ID} for resource ${resourceId}.`);
}

main()
  .catch(() => {
    console.error(checkOnly ? "Mobile OAuth client check failed." : "Mobile OAuth provisioning failed. Check the environment and database configuration.");
    process.exitCode = 1;
  })
  .finally(async () => { await prisma.$disconnect(); });
