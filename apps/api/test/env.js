process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? 'postgresql://campus:campus_local_only@localhost:5433/campus_test';
process.env.REDIS_URL = process.env.TEST_REDIS_URL ?? 'redis://localhost:6380/1';
process.env.JWT_SECRET = 'test-only-secret-that-is-long-enough-to-pass';
process.env.LOG_LEVEL = 'silent';
// A busy machine must not turn an expected cache HIT into a BYPASS.
process.env.REDIS_TIMEOUT_MS = '5000';
// Workers share one database, so each gets its own cache namespace.
process.env.CACHE_PREFIX = `test-${process.env.JEST_WORKER_ID}`;
