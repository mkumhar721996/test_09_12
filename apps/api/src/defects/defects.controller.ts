import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { CurrentUser } from './current-user';
import { Defect, Role, UpdateDefectInput } from './defect.types';
import { DefectsService } from './defects.service';

@Controller('defects')
export class DefectsController {
  constructor(private readonly defects: DefectsService) {}

  // Declared before `:id` so "session" is not read as a defect id.
  @Get('session')
  session(@CurrentUser() user: { role: Role }): { role: Role } {
    return user;
  }

  @Get()
  list(@Query('q') q?: string, @Query('status') status?: string): Promise<Defect[]> {
    return this.defects.list({ q, status });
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
