<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep Trust score math in a pure browser-safe module with concrete rule tests; scoring must not depend on UI state.
- Convert weighted native ratios to percentage points before blending with the bureau seed; the two performance sources must share a scale.
- Raw dispute inputs exclude escalated disputes; add their decayed friction exactly once before the pending penalty to avoid double-counting.
- Render all scored avatars with the shared interactive TrustRing; one breakdown must reflect the same calculation as the displayed ring.
- Keep illustrative Trust histories separate from scoring logic until real transactions are connected; demo records must never imply verification.
- Keep Leaflet imports isolated in a lazy-loaded map rendered behind ClientOnly; browser-only mapping must not enter SSR evaluation.
- Use one filtered producer collection and selected ID for stories, map pins, and offer summaries so discovery stays synchronized.
- Sign-in is email/password accounts with no roles; storefront access must not depend on an account role.
- Screens read one typed store (`src/lib/sandbox-store.ts`); `src/lib/cloud-sync.ts` alone hydrates it from Lovable Cloud on sign-in and writes changes back, so screens never call the database for the user's own data.
- Profiles, storefronts and offers are real tables (storefronts/live offers publicly readable); chats, commitments, wallet and likes sit in one owner-only `user_activity` JSON row because counterparts are still simulated.
- Media lives in the private `media` bucket under `<userId>/` with long-lived signed links, because workspace policy blocks public buckets.
- "Animate with AI" is image-to-video with google/gemini-omni-1.2-flash: start and poll via `animate.functions.ts`, one job tracked in `video_jobs`, finished clip copied to storage since gateway copies expire.
- Keep retail/wholesale validation and quantity selection in the pure browser-safe offer-pricing module; retain the existing price field for retail so legacy offers work unchanged.
- Commitment transitions and escrow effects are pure (`commitments.ts`, `escrow.ts`) and applied together atomically by the store; never mutate wallet or status separately.
- Personal Trust inputs derive only from commitment history via `activity-trust.ts`; no activity means the bureau seed alone.
- Every non-discovery map uses the shared lazy `LazyMap`; OSM tiles, Nominatim search throttled to 1 req/s, OSRM routes with straight-line fallback.
