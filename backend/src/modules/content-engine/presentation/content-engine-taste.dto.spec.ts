import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { TasteNoteDto } from './content-engine-taste.dto';

const problems = (body: object) =>
  validateSync(plainToInstance(TasteNoteDto, body)).map(
    ({ property }) => property,
  );

it('takes a note with the time of the one it replaces, or null', () => {
  expect(problems({ text: '', updatedAt: null })).toEqual([]);
  expect(problems({ text: 'أ', updatedAt: '2026-12-26T10:00:00.000Z' })).toEqual(
    [],
  );
  expect(problems({ text: 'أ' })).toEqual(['updatedAt']);
  expect(problems({ text: 'أ'.repeat(1201), updatedAt: 'x' }).sort()).toEqual([
    'text',
    'updatedAt',
  ]);
});
