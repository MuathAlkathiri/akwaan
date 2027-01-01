/**
 * Lists the published song and FIFA questions whose singer or player nobody
 * knows, so a match cannot keep them apart (`draw-people.ts`). Read only: it
 * writes nothing to the database, and there is no flag that would.
 *
 * The database comes only from QUESTIONS_MONGODB_URI, which is never printed.
 * Run from `backend/`:
 *
 *   QUESTIONS_MONGODB_URI=... npx ts-node --project tsconfig.json \
 *     -r tsconfig-paths/register ../ai/scripts/list_questions_without_person.ts
 *
 * One JSON line for each question, then the counts of each Scope on stderr. A
 * song on the list needs its singer's store id in `mechanicPayload.drawArtists`
 * or a row in the song library.
 */
import { listQuestionsWithoutPerson } from "../../backend/src/scripts/questions-without-person";

listQuestionsWithoutPerson(process.env.QUESTIONS_MONGODB_URI).catch(
  (error: unknown) => {
    const text = error instanceof Error ? error.message : String(error);
    console.error(text.replace(/mongodb(\+srv)?:\/\/\S+/g, "<uri>"));
    process.exitCode = 1;
  },
);
