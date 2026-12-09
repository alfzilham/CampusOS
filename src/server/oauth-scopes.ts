export const API_RESOURCE_SCOPE_DESCRIPTIONS = {
  "profile:read": "Read the authenticated CampusOS profile",
  "tasks:read": "Read tasks owned by the authenticated account",
  "schedule:read": "Read schedule data owned by the authenticated account",
  "notifications:read": "Read notifications owned by the authenticated account",
  "notifications:write": "Update read state on notifications owned by the authenticated account",
  "academic:read": "Read shared academic data and records owned by the authenticated account",
  "academic:write": "Perform academic actions for the authenticated account, such as enrolling and attendance check-in",
} as const;

export const API_RESOURCE_SCOPES = Object.keys(API_RESOURCE_SCOPE_DESCRIPTIONS) as (keyof typeof API_RESOURCE_SCOPE_DESCRIPTIONS)[];
export const OAUTH_PROTOCOL_SCOPES = ["openid", "profile", "offline_access"] as const;
export const OAUTH_SUPPORTED_SCOPES = [...OAUTH_PROTOCOL_SCOPES, ...API_RESOURCE_SCOPES];

export function getProtectedResourceMetadata(baseUrl: string) {
  const authServer = `${baseUrl.replace(/\/$/, "")}/api/v1/auth`;
  return {
    resource: new URL("/api/v1", baseUrl).toString().replace(/\/$/, ""),
    authorization_servers: [authServer],
    scopes_supported: [...API_RESOURCE_SCOPES],
    bearer_methods_supported: ["header"],
  };
}
