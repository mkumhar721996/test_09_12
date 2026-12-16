import {
  Body,
  Controller,
  Get,
  Inject,
  NotFoundException,
  Param,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthenticatedUser, JwtAuthGuard } from '../auth/jwt-auth.guard';
import { EmployeeSelfView, toSelfView } from './employee-self-view';
import { EMPLOYEES_REPOSITORY, EmployeesRepository } from './employees.repository';
import { parseContactUpdate } from './update-contact.dto';

@Controller()
@UseGuards(JwtAuthGuard)
export class EmployeesController {
  constructor(@Inject(EMPLOYEES_REPOSITORY) private readonly repo: EmployeesRepository) {}

  @Get('me/employee')
  async getMine(@CurrentUser() user: AuthenticatedUser): Promise<EmployeeSelfView> {
    const row = await this.repo.findByOkta(user.tenantId, user.subject);
    if (!row) throw notFound();
    return toSelfView(row);
  }

  // Exists only to answer 404 for any id that is not the caller's own.
  @Get('employees/:id')
  async getById(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<EmployeeSelfView> {
    const mine = await this.getMine(user);
    if (mine.id !== id) throw notFound();
    return mine;
  }

  @Patch('me/employee/contact')
  async updateContact(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: unknown,
  ): Promise<EmployeeSelfView> {
    const contact = parseContactUpdate(body);
    const row = await this.repo.updateContact(user.tenantId, user.subject, contact);
    if (!row) throw notFound();
    return toSelfView(row);
  }
}

function notFound(): NotFoundException {
  return new NotFoundException('Employee record not found');
}
