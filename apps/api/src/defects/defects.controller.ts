import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { CurrentUser, CurrentUserInfo } from './current-user';
import { Defect } from './defect.types';
import { DefectsService } from './defects.service';
import { UpdateDefectInput } from './update-defect.dto';

@Controller('defects')
export class DefectsController {
  constructor(private readonly service: DefectsService) {}

  // The signed-in person's role, so the Web App never decides it client-side.
  @Get('me')
  me(@CurrentUser() user: CurrentUserInfo): CurrentUserInfo {
    return { role: user.role };
  }

  @Get(':id')
  get(@CurrentUser() _user: CurrentUserInfo, @Param('id') id: string): Promise<Defect> {
    return this.service.get(id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: CurrentUserInfo,
    @Param('id') id: string,
    @Body() input: UpdateDefectInput,
  ): Promise<Defect> {
    return this.service.update(id, user, input);
  }
}
