import { defineConfig } from 'vitest/config';

// Unit tests and the SSRF suite. They never touch the network: every request and DNS answer is faked,
// except S16, which only proves a real request to localhost is refused before any connection.
export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
});
