// Test chạy trên CSDL riêng khamnha_test, không đụng dữ liệu demo.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globalSetup: './tests/chuan-bi.ts',
    env: {
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? 'postgres://khamnha:khamnha@localhost:5433/khamnha_test',
      JWT_SECRET: 'bi-mat-chi-dung-khi-test',
    },
  },
});
