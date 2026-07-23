export default () => ({
  env: process.env.NODE_ENV ?? 'development',
  port: parseInt(process.env.PORT ?? '3000', 10),
  apiPrefix: process.env.API_PREFIX ?? 'api/v1',
  corsOrigins: (process.env.CORS_ORIGINS ?? '').split(',').filter(Boolean),

  database: {
    // 'sqlite' needs nothing else installed - a single local file (DB_SQLITE_PATH).
    // 'postgres' is the Docker/production path. Desktop mode (see desktop/) sets DB_TYPE=sqlite.
    type: (process.env.DB_TYPE as 'postgres' | 'sqlite') ?? 'postgres',
    sqlitePath: process.env.DB_SQLITE_PATH ?? 'sentinelearth.sqlite',
    host: process.env.DB_HOST ?? 'localhost',
    port: parseInt(process.env.DB_PORT ?? '5432', 10),
    username: process.env.DB_USERNAME ?? 'sentinelearth',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_DATABASE ?? 'sentinelearth',
    ssl: process.env.DB_SSL === 'true',
  },

  redis: {
    // Unset REDIS_HOST to run with an in-memory cache instead - no Redis to install/run.
    enabled: Boolean(process.env.REDIS_HOST),
    host: process.env.REDIS_HOST ?? 'localhost',
    port: parseInt(process.env.REDIS_PORT ?? '6379', 10),
    password: process.env.REDIS_PASSWORD || undefined,
  },

  auth: {
    accessSecret: process.env.JWT_ACCESS_SECRET ?? 'dev-access-secret',
    accessTtl: process.env.JWT_ACCESS_TTL ?? '900s',
    refreshSecret: process.env.JWT_REFRESH_SECRET ?? 'dev-refresh-secret',
    refreshTtl: process.env.JWT_REFRESH_TTL ?? '30d',
    googleClientId: process.env.GOOGLE_OAUTH_CLIENT_ID ?? '',
    appleClientId: process.env.APPLE_OAUTH_CLIENT_ID ?? '',
  },

  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID ?? '',
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL ?? '',
    privateKey: (process.env.FIREBASE_PRIVATE_KEY ?? '').replace(/\\n/g, '\n'),
  },

  providers: {
    nasaFirmsMapKey: process.env.NASA_FIRMS_MAP_KEY ?? '',
    openWeatherApiKey: process.env.OPENWEATHER_API_KEY ?? '',
    nwsUserAgent: process.env.NWS_USER_AGENT ?? 'SentinelEarth (contact@example.com)',
  },

  ai: {
    anthropicApiKey: process.env.ANTHROPIC_API_KEY ?? '',
    model: process.env.AI_MODEL ?? 'claude-sonnet-5',
  },

  throttle: {
    ttl: parseInt(process.env.THROTTLE_TTL ?? '60', 10),
    limit: parseInt(process.env.THROTTLE_LIMIT ?? '100', 10),
  },
});
