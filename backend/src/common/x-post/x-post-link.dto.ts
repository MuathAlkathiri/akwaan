import { BadRequestException } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength } from 'class-validator';
import { postIdFromLink } from './x-post-link';

/** What Admin saves for a post that players reply to with their results. */
export class XPostLinkDto {
  /** The post's own link on X. Empty takes the post away. */
  @ApiProperty({ example: 'https://x.com/playakwaan/status/1234567890' })
  @IsString()
  @MaxLength(300)
  link!: string;
}

/** The post's number, or `null` for an empty link. Anything else is refused. */
export function savedPostId({ link }: XPostLinkDto): string | null {
  if (!link.trim()) return null;
  const postId = postIdFromLink(link);
  if (!postId) throw new BadRequestException('Not a link to a post on X.');
  return postId;
}
