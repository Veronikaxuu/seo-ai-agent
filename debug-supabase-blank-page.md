# [OPEN] Debug Session: supabase-blank-page

## Symptom
- `npm run dev` started successfully at `http://localhost:5173/`
- Browser opens to a blank page

## Scope
- Only investigate runtime error causing blank React page
- Do not modify page UI
- Do not refactor project structure

## Hypotheses
1. `src/lib/supabaseClient.ts` throws during module initialization because env vars are missing.
2. `.env.local` is not being loaded by Vite, so `VITE_SUPABASE_URL` or `VITE_SUPABASE_ANON_KEY` is undefined at runtime.
3. Recent Supabase-related code is imported on app startup and crashes before React finishes mounting.
4. `main.tsx` / `App.tsx` renders correctly, but a first-screen component throws during initial render.
5. The browser console contains a runtime error not visible from build output alone.

## Evidence Log
- `.env.local` read failed: file does not exist in project root.
- `Glob` search found no `.env*` or `.evn*` files in project root.
- `App.tsx` statically imports `DataSourceManagement`.
- `DataSourceManagement` imports `src/lib/dataSources.ts`.
- `src/lib/dataSources.ts` imports `src/lib/supabaseClient.ts`.
- Original `supabaseClient.ts` threw at module load time when env vars were missing.

## Actions
- Added runtime instrumentation to `src/main.tsx`, `src/App.tsx`, and `src/lib/supabaseClient.ts`.
- Refactored `src/lib/supabaseClient.ts` to lazy-create the client through `getSupabaseClient()`.
- Updated `src/lib/dataSources.ts` to call `getSupabaseClient()` inside data access methods.

## Fix
- Prevent app-wide crash caused by eager module initialization when Supabase env vars are absent.
- Keep the missing env error behavior scoped to actual Supabase usage instead of first app render.

## Verification
- Pending user refresh / browser verification
- Pending build verification
