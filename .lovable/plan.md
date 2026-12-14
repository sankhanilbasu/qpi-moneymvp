# Cloud data, storefront photos and "Animate with AI"

## What you'll get
- Lovable Cloud is turned on. Accounts, storefronts, offers, chats, commitments and the wallet are saved online instead of only in this browser, so they follow you across devices.
- Sign in uses real email accounts (Sign up becomes active). The sandbox labels on ID checks and payments stay.
- Storefront step: add a cover photo for the storefront (in addition to the logo-free name, category and location).
- Offer step: add several photos (up to 5) instead of one.
- Each photo gets an "Animate with AI" button. It turns the photo into a 5-second video, shows progress while it's made (about 1–2 minutes), and lets you keep or remove the result. The video then plays in the Discover feed like the demo storefronts.
- Demo storefronts with videos stay exactly as they are.

## Steps
1. Turn on Lovable Cloud; create tables for profiles, storefronts, offers (with photos and videos), chat threads and messages, commitments, and wallet entries, each visible only to the right people.
2. Turn on email sign-in; replace the sandbox login and onboarding saving with real accounts.
3. Move the sandbox store's reads and writes to Cloud, keeping the same screens and rules (escrow, commitments, Trust score).
4. Add a photo storage area; storefront cover and multi-photo offer upload.
5. Add "Animate with AI" using a Google video model; save the finished video to storage and attach it to the storefront or offer.
6. Show user videos in Discover feed and offer pages; run tests and check every flow.

## Technical details
- Tables: profiles, storefronts, offers, offer_media (photo_url, video_url, status), threads, messages, commitments, wallet_ledger; RLS by owner, threads by participants; public read for published storefronts/offers.
- Storage bucket `media` (public read, owner write under user-id folder).
- Server function calls `@lovable.dev/ai-gateway` generateVideo with google/gemini-omni-1.2-flash (image-to-video, 5s), polls getVideo, downloads and uploads to storage; only started from the button, one job at a time per photo.
- Escrow/commitment transitions stay pure; the store layer swaps from localStorage to Cloud in sandbox-store.ts.
- Existing browser-only sandbox data is not migrated.

## Optional ideas
- Let buyers see a "made with AI" tag on animated videos.
