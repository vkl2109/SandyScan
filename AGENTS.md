# SandyScan

## Architecture

- Use React 19, TypeScript, Vite and React Router. Keep one QueryClientProvider in src/main.tsx, route definitions in src/App.tsx, and page composition in src/routes. Use native controls, CSS modules for component styles and src/styles/global.css for shared styles.
- Keep UI state local. useAccount owns the auth subscription and clears the query cache across accounts. RootLayout remounts private UI when the user changes. Keep drafts, filters, open dialogs and scans in memory. Stop camera tracks when the scanner closes, including streams that resolve after unmount.
- Use the public OAuth client at auth.vincentkle.com with authorization code, S256 PKCE, state, nonce and the existing sandyscan-auth storage key. Return directly to the app origin. Keep https://sandyscan.vercel.app/ in the Supabase redirect allowlist and VITE_SUPABASE_PUBLISHABLE_KEY in Vercel.
- Use typed openapi-fetch transport in src/api.ts. Define endpoint calls in src/data.ts and TanStack Query hooks in src/hooks/useCodes.ts. Scope queries to the active account. Refresh on successful mutations, focus and a 30-second foreground interval. Never retry writes or subscribe to database change events. Preserve owner-only access. Never use an email or client-provided owner ID to claim data.

## Verification and releases

- Use Node 24. Run npm ci, npm run typecheck, npm run lint, npm test and npm run build. Set CHROMIUM_PATH or install Playwright Chromium. npm test runs Vitest client units (test:client) followed by Playwright (test:coverage). Cover every endpoint in both suites, use synthetic data and keep tests offline. Check mobile and desktop layouts after UI changes.
- Keep database changes, RLS, Zod validation and Hono handlers in vkl2109/vincentle_backend. Read its AGENTS.md first. Regenerate src/api.generated.d.ts with the backend sync-clients script and run npm run test:all there with all six sibling clients for contract changes. Deploy backend prerequisites via Supabase MCP to verified project qpygzecioddopfvegved before dependent frontend pushes. Frontend-only changes require no backend deployment.
- Never commit privileged keys or customer data. Verify Vercel production after pushing main.

## Security maintenance

Group routine Dependabot minor and patch updates monthly. Review major upgrades separately. Keep security updates enabled independently of the monthly schedule. Review lockfile changes and run the full tests before merging. Keep framing, base URI and object restrictions enforced. Check report-only CSP in browser devtools for Google login and camera scanning (camera is self only) before enforcing additional directives. Keep server credentials out of the browser.
