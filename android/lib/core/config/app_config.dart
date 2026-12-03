class AppConfig {
  const AppConfig._();

  static const apiBaseUrl = String.fromEnvironment(
    "API_BASE_URL",
    defaultValue: "http://10.0.2.2:3000",
  );
  static const oauthClientId = String.fromEnvironment("CAMPUSOS_OAUTH_CLIENT_ID");
  static const demoMode = bool.fromEnvironment("CAMPUSOS_DEMO_MODE", defaultValue: false);
  static const redirectUri = "com.campusos.app:/oauth2redirect";
  static const discoveryUrl = "$apiBaseUrl/api/v1/auth/.well-known/openid-configuration";
  static const resource = "$apiBaseUrl/api/v1";
}
