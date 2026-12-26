import { Type } from 'class-transformer';
import { IsDate, IsString, MaxLength, ValidateIf } from 'class-validator';
import { MAX_TASTE_NOTE_LENGTH } from '../domain/owner-taste-notes';

export class TasteNoteDto {
  /** Empty: no note for this World. */
  @IsString()
  @MaxLength(MAX_TASTE_NOTE_LENGTH)
  text!: string;

  /** When the edited note was saved; null for a first note. */
  @ValidateIf(({ updatedAt }: TasteNoteDto) => updatedAt !== null)
  @Type(() => Date)
  @IsDate()
  updatedAt!: Date | null;
}
