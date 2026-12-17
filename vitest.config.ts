import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@db': fileURLToPath(new URL('./db', import.meta.url)),
      // `server-only` wirft außerhalb von Next; in Unit-Tests neutralisieren.
      'server-only': fileURLToPath(new URL('./tests/stubs/server-only.ts', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'tests/unit/**/*.test.ts'],
    exclude: ['node_modules', '.next', 'tests/e2e/**'],
    testTimeout: 30_000,
    hookTimeout: 60_000,
    // Zwei Kerne: die eingebettete Datenbank startet pro Datei, daher begrenzen.
    maxWorkers: 2,
  },
})
