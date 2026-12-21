import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { CurrentUser } from './current-user';
import { Defect, DefectPage, Role, UpdateDefectInput } from './defect.types';
import { DefectsService } from './defects.service';

@Controller('defects')
export class DefectsController {
  constructor(private readonly defects: DefectsService) {}

  // Declared before `:id` so "session" is not read as a defect id.
  @Get('session')
  session(@CurrentUser() user: { role: Role }): { role: Role } {
    return user;
  }

  // Needs a user so an unauthenticated request is a 401; every role sees all projects.
  @Get()
  list(
    @CurrentUser() _user: { role: Role },
    @Query() query: Record<string, string | undefined>,
  ): Promise<DefectPage> {
    return this.defects.list(query);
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
}
