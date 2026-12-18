import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { CurrentUser } from './current-user';
import { ChangeStatusInput, Defect, Role, UpdateDefectInput } from './defect.types';
import { DefectsService } from './defects.service';

@Controller('defects')
export class DefectsController {
  constructor(private readonly defects: DefectsService) {}

  // Declared before `:id` so "session" is not read as a defect id.
  @Get('session')
  session(@CurrentUser() user: { role: Role }): { role: Role } {
    return { role: user.role };
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<Defect> {
    return this.defects.get(id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: { role: Role },
    @Param('id') id: string,
    @Body() body: UpdateDefectInput,
  ): Promise<Defect> {
    return this.defects.update(id, user, body);
  }

  @Post(':id/status')
  changeStatus(
    @CurrentUser() user: { role: Role; sub?: string },
    @Param('id') id: string,
    @Body() body: ChangeStatusInput,
  ): Promise<Defect> {
    return this.defects.changeStatus(id, user, body);
  }
}
