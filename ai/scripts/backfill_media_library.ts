/**
 * One-time backfill: pictures of already published questions into the media
 * library (`engine_media_library`), by the same rules a publish now applies.
 *
 * Dry run by default; `--apply` writes. The database comes only from
 * MEDIA_LIBRARY_MONGODB_URI, which is never printed, and has no default.
 * Run from `backend/`, on staging first:
 *
 *   MEDIA_LIBRARY_MONGODB_URI=... npm run backfill:media-library
 *   MEDIA_LIBRARY_MONGODB_URI=... npm run backfill:media-library -- --apply
 *
 * Rules, command line and tests: backend/src/scripts/media-library-backfill.ts
 */
import { backfillMediaLibraryCli } from "../../backend/src/scripts/media-library-backfill";

void backfillMediaLibraryCli(process.argv.slice(2), process.env);
