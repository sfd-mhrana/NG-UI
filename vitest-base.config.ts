import { defineConfig } from 'vitest/config';

/**
 * Shared Vitest config for all migrated projects (see angular.json `runnerConfig: true`).
 * Jasmine auto-restores spies between specs; Vitest does not unless configured here.
 */
export default defineConfig({
  test: {
    restoreMocks: true,
    setupFiles: ['./vitest-setup.ts'],
  },
});
