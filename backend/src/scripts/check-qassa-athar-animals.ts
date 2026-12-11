import {
  QASSA_ATHAR_ROUND_COUNT,
  qassaAtharNearLookalikes,
  validateQassaAtharDataset,
} from '../modules/live-game-sessions/domain/qassa-athar-clues';
import {
  QASSA_ATHAR_ANIMALS_FILE_COLUMNS,
  QASSA_ATHAR_DATASET,
} from '../modules/live-game-sessions/domain/qassa-athar-dataset';

/**
 * Checks the «خمّن المخفي» animal file the way the game does, and prints what is
 * wrong in words. Reads one file and writes nothing.
 *
 *   npm run check:qassa-athar --workspace backend
 *
 * Exit code 1 means the challenge would refuse to start on this list.
 */
const SCOPES = ['savanna', 'jungle', 'marine', 'birds', 'desert', 'venomous'];

function main(): number {
  const dataset = QASSA_ATHAR_DATASET;
  const problems = validateQassaAtharDataset(dataset, { scopeIds: SCOPES }).map(
    (problem) => `${problem.path}: ${problem.message}`,
  );
  const declared = dataset.columns.map((column) => column.key);
  if (declared.join() !== [...QASSA_ATHAR_ANIMALS_FILE_COLUMNS].join()) {
    problems.push(
      `columns: the file lists [${QASSA_ATHAR_ANIMALS_FILE_COLUMNS.join(', ')}] but the game declares [${declared.join(', ')}]`,
    );
  }
  const name = (id: string) =>
    dataset.animals.find((animal) => animal.id === id)?.nameAr ?? id;
  console.log(`${dataset.animals.length} animals, ${declared.length} columns`);
  for (const scope of SCOPES) {
    const count = dataset.animals.filter((a) => a.scopeId === scope).length;
    const thin = count < QASSA_ATHAR_ROUND_COUNT;
    console.log(`  ${scope}: ${count}${thin ? '  <- too few to play' : ''}`);
    if (thin) problems.push(`scope ${scope}: needs ${QASSA_ATHAR_ROUND_COUNT}`);
  }
  // Advisory: allowed, but a reviewer should look at each pair.
  const near = problems.length ? [] : qassaAtharNearLookalikes(dataset);
  if (near.length) {
    console.log(`\nNear twins (allowed, review them): ${near.length}`);
    for (const [left, right] of near) {
      console.log(`  «${name(left)}» / «${name(right)}»`);
    }
  }
  if (problems.length) {
    console.log(`\nPROBLEMS: ${problems.length}`);
    for (const problem of problems) console.log(`  - ${problem}`);
    return 1;
  }
  console.log('\nOK: the list passes every check the game makes.');
  return 0;
}

process.exit(main());
