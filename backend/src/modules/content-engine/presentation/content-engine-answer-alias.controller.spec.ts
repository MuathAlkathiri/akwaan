import { GUARDS_METADATA } from '@nestjs/common/constants';
import { ROLES_KEY } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { UserRole } from '../../users/schemas/user.schema';
import { ContentEngineAnswerAliasController } from './content-engine-answer-alias.controller';

describe('ContentEngineAnswerAliasController', () => {
  it('requires the existing admin role and JWT guards', () => {
    expect(
      Reflect.getMetadata(ROLES_KEY, ContentEngineAnswerAliasController),
    ).toEqual([UserRole.ADMIN]);
    expect(
      Reflect.getMetadata(GUARDS_METADATA, ContentEngineAnswerAliasController),
    ).toEqual([JwtAuthGuard, RolesGuard]);
  });
});
