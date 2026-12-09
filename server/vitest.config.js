import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./tests/setup.js'],
    // Each test file starts its own in-memory MongoDB; running them one at a time keeps that cheap.
    fileParallelism: false,
    // The very first run downloads a MongoDB binary, which can take a while.
    hookTimeout: 120_000,
    testTimeout: 15_000,
  },
});
