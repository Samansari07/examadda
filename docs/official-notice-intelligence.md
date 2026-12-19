# SarkariPrep Official Notice Intelligence

## What is included
- The source registry starts from `config/official-sources.json` (currently 78 registered official source entries).
- `scripts/notice-intelligence-engine.mjs` scans primary, alternate and discovery URLs with bounded concurrency and retries.
- HTML links and PDFs are discovered; PDF text is extracted with Poppler and OCR is attempted for image-only PDFs when Tesseract is available.
- Each notice is stored with a canonical URL, SHA-256 document hash, extracted facts, confidence and lifecycle status.
- Each extracted field has an evidence row containing its source URL, document hash, page number, supporting snippet, extraction method and confidence.
- Exceptions are sent to `notice_review_queue`; the review screen is `/admin/notice-review`.
- The engine runs every six hours from GitHub Actions and writes a JSON run report artifact.

## Database
Migration: `supabase/migrations/202612190001_notice_intelligence_engine.sql`.

Tables:
- `official_source_registry`
- `official_source_checks`
- `official_notices`
- `notice_evidence`
- `notice_review_queue`
- `notice_audit_log`

All six tables have RLS enabled and no public/anonymous policies. Only server-side service credentials should access them.

## Required secrets
The database schema and the 78 source registry records are already provisioned in the linked Supabase project. To enable recurring ingestion and the review screen, add these values:

### GitHub repository Actions secrets
Repository → Settings → Secrets and variables → Actions → New repository secret:
- `SUPABASE_URL` = `https://mrkxmwqnrxhlcoquvnfg.supabase.co`
- `SUPABASE_SERVICE_ROLE_KEY` = the project's server-side secret key from Supabase Dashboard → Project Settings → API Keys. Never use a publishable/anon key here.

### Vercel production environment variables
Add:
- `SUPABASE_URL` = `https://mrkxmwqnrxhlcoquvnfg.supabase.co`
- `SUPABASE_SERVICE_ROLE_KEY` = the same server-side secret key (server-only; never prefix with `NEXT_PUBLIC_`)
- `NOTICE_REVIEW_SECRET` = a new, long random secret. The review page asks for this key.

Redeploy the Vercel project after adding the variables. Do not commit secret values to Git.

## Review process
1. Open `/admin/notice-review`.
2. Enter `NOTICE_REVIEW_SECRET`.
3. Open the original official notice and inspect the extracted facts and hash.
4. Approve & publish only after checking the original document. Reject false positives.
5. Every decision is written to `notice_audit_log`.

## Publication policy
- Weak/ambiguous extraction is never silently published; it goes to human review.
- The extractor is deliberately conservative and only identifies a small set of core fields. It does not claim that unextracted fields are verified.
- Automated `verified` status is a machine validation state, not a substitute for a human approval to publish.
- Existing human decisions are preserved on later scans.
- Unreachable means a scan could not fetch the source in that run; it does not mean the authority site is permanently dead.

## Operational limitations
The source registry and database are live. GitHub Actions and Vercel cannot receive the service-role secret through this code change, so recurring database writes and the review UI remain gated until the secrets above are added by an account owner. The public/publishable key is intentionally insufficient because the operational tables deny public access.
