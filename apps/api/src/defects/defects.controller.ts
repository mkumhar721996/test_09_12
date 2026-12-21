import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { CurrentUser, DefectActor } from './current-user';
import { Defect, Role, UpdateDefectInput } from './defect.types';
import { DefectsService } from './defects.service';

@Controller('defects')
export class DefectsController {
  constructor(private readonly defects: DefectsService) {}

  // Declared before `:id` so "session" is not read as a defect id.
  @Get('session')
  session(@CurrentUser() user: DefectActor): { role: Role } {
    return { role: user.role };
  }

  @Get(':id')
  findOne(@CurrentUser() user: DefectActor, @Param('id') id: string): Promise<Defect> {
    return this.defects.get(user.tenantId, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: DefectActor,
    @Param('id') id: string,
    @Body() body: UpdateDefectInput,
  ): Promise<Defect> {
    return this.defects.update(user.tenantId, id, user, body);
  }
}
