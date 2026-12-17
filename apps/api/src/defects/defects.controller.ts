import { Controller, Get, Inject, NotFoundException, Param } from '@nestjs/common';
import { DEFECT_REPOSITORY } from './defect.repository';
import { Defect, DefectRepository } from './defect.types';

@Controller('defects')
export class DefectsController {
  constructor(@Inject(DEFECT_REPOSITORY) private readonly repository: DefectRepository) {}

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<Defect> {
    const defect = await this.repository.findById(id);
    if (!defect) throw new NotFoundException('Defect not found');
    return defect;
  }
}
