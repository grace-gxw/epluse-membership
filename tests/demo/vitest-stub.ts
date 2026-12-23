// tests/db/helpers.ts asks vitest where the database is. The demo runs without vitest, so main.ts puts the address here.
export const inject = () => (globalThis as unknown as { demoDb: { host: string; port: number; database?: string } }).demoDb
export const afterAll = () => {}
