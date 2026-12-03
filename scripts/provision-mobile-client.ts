import { loadEnvConfig } from "@next/env";
import { PrismaPg } from "@prisma/adapter-pg";
import { randomUUID } from "node:crypto";
import { PrismaClient } from "../src/generated/prisma/client";
import { getApiResource, serverEnvSchema } from "../src/server/env-schema";

loadEnvConfig(process.cwd());

const env = serverEnvSchema.parse(process.env);
const mobileRedirectUri = env.CAMPUSOS_MOBILE_REDIRECT_URI;
if (env.CAMPUSOS_DEMO_MODE || !env.DATABASE_URL || !mobileRedirectUri) {
  throw new Error("Set CAMPUSOS_DEMO_MODE=false, DATABASE_URL, and CAMPUSOS_MOBILE_REDIRECT_URI before provisioning the mobile client.");
}
const redirectUri: string = mobileRedirectUri;

const redirect = new URL(redirectUri);
const validHttps = redirect.protocol === "https:";
const validNativeScheme = /^[a-z][a-z0-9+.-]*\.[a-z0-9+.-]+:\/[^\s]*$/i.test(redirectUri);
if (!validHttps && !validNativeScheme) {
  throw new Error("The mobile redirect URI must be HTTPS or a reverse-domain native URI such as com.example.app:/oauth/callback.");
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: env.DATABASE_URL, max: 2 }) });
const resourceId = getApiResource(env.BETTER_AUTH_URL);
const scopes = ["openid", "profile", "offline_access", "profile:read", "tasks:read", "schedule:read", "notifications:read", "notifications:write", "academic:read"];

async function main() {
  await prisma.oauthResource.upsert({
    where: { identifier: resourceId },
    update: { name: "CampusOS API", allowedScopes: ["profile:read", "tasks:read", "schedule:read", "notifications:read", "notifications:write", "academic:read"], accessTokenTtl: 600, refreshTokenTtl: 2_592_000 },
    create: { id: randomUUID(), identifier: resourceId, name: "CampusOS API", allowedScopes: ["profile:read", "tasks:read", "schedule:read", "notifications:read", "notifications:write", "academic:read"], accessTokenTtl: 600, refreshTokenTtl: 2_592_000 },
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
  .catch((error: unknown) => { console.error(error); process.exitCode = 1; })
  .finally(async () => { await prisma.$disconnect(); });
