import { createAuthClient } from "better-auth/react";
import { usernameClient } from "better-auth/client/plugins";
import { oauthProviderClient } from "@better-auth/oauth-provider/client";

export const authClient = createAuthClient({
  basePath: "/api/v1/auth",
  plugins: [usernameClient(), oauthProviderClient()],
});
