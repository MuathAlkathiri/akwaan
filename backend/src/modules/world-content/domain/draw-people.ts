import { SONG_DRAW_TAG_PREFIX, drawTagsOf, songTagsOf } from './draw-tags';
import { ContentMediaType } from './world-content.constants';

/**
 * Who a question shows or plays (owner, 2027-01-01): one player on two FIFA
 * cards, or one singer in two song questions, looks like the same question
 * again. A match asks about each of them once while it can.
 *
 * A preference, never a rule: unlike `drawTags`, nothing is refused for it.
 * It is read from what an item already stores, so a published one counts too.
 * These are references; who a track's singer is, `SongSingers` knows.
 */
export const PLAYER_PERSON_PREFIX = 'player:';
/** A player by EA's own id, as an FC card names them. */
export const EA_PLAYER_PERSON_PREFIX = 'ea:';
export const TRACK_PERSON_PREFIX = 'track:';
/** A singer by the store's id, for a song no list of ours holds. */
export const ARTIST_PERSON_PREFIX = 'artist:';

/** `mechanicPayload.drawArtists`: store ids of the singers a question plays. */
export const DRAW_ARTISTS_FIELD = 'drawArtists';

/**
 * The FIFA card families tag each card with its player, and some of them with
 * its edition as well («old-card-fifa-16»), which is nobody.
 */
const PLAYER_TAG = /^old-card-(?!fifa-\d+$)(.+)$/;
/** «قبل لا يصير نجم» has no tag: its entry is `<player>-fifa-<edition>`. */
const PLAYER_ENTRY = /^family-bank:before-the-fame:(.+)-fifa-\d{2}$/;
const FC_CARD = /^composed:fc:[^:]+:fc\d{2}:(\d+)/;
const SONG_SOUND = /^composed:song-sound:([^:]+):(.+)$/;

/** The tag that names a FIFA card's player. */
export const playerTagOf = (
  tags: readonly string[] | undefined,
): string | undefined => tags?.find((tag) => PLAYER_TAG.test(tag));

/** The songs a question really plays: a title among the options is not heard. */
function tracksHeard(item: PeopleSource): string[] {
  const tracks = songTagsOf(item).map((tag) =>
    tag.slice(SONG_DRAW_TAG_PREFIX.length),
  );
  const [, family, asked] =
    SONG_SOUND.exec(String(item.metadata?.entityId ?? '')) ?? [];
  if (family === 'song-in-reverse')
    return tracks.filter((track) => track === asked);
  if (family === 'mixed-songs')
    return tracks.filter((track) => track !== asked);
  return tracks;
}

interface PeopleSource {
  mechanicPayload?: unknown;
  metadata?: { entityId?: unknown } | null;
  media?: unknown;
}

/** References to everyone the item shows or plays; none for any other item. */
export function drawPeopleOf(item: PeopleSource): string[] {
  const people = new Set<string>();
  const entityId = String(item.metadata?.entityId ?? '');
  for (const tag of drawTagsOf(item.mechanicPayload)) {
    const player = PLAYER_TAG.exec(tag)?.[1];
    if (player) people.add(`${PLAYER_PERSON_PREFIX}${player}`);
  }
  const named = PLAYER_ENTRY.exec(entityId)?.[1];
  if (named) people.add(`${PLAYER_PERSON_PREFIX}${named}`);
  const eaId = FC_CARD.exec(entityId)?.[1];
  if (eaId) people.add(`${EA_PLAYER_PERSON_PREFIX}${eaId}`);
  const type = (item.media as { type?: unknown } | null | undefined)?.type;
  if (type === ContentMediaType.AUDIO || type === ContentMediaType.VIDEO) {
    for (const track of tracksHeard(item))
      people.add(`${TRACK_PERSON_PREFIX}${track}`);
    const artists = (
      item.mechanicPayload as Record<string, unknown> | null | undefined
    )?.[DRAW_ARTISTS_FIELD];
    if (Array.isArray(artists))
      for (const id of artists)
        if (Number.isInteger(id)) people.add(`${ARTIST_PERSON_PREFIX}${id}`);
  }
  return [...people];
}
