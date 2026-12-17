import { NotFoundException } from '@nestjs/common';
import { DefectsController } from './defects.controller';
import { Defect, DefectRepository } from './defect.types';

const defect: Defect = {
  id: 'DEF-1',
  title: 'Login fails',
  description: 'Cannot log in',
  severity: null,
  priority: 'High',
  project: 'Payroll',
  component: null,
  attachments: [{ id: 'A1', fileName: 'trace.log', contentType: 'text/plain', sizeBytes: 12 }],
};

describe('DefectsController', () => {
  const repo = { findById: jest.fn() } as jest.Mocked<DefectRepository>;
  const controller = new DefectsController(repo);

  it('returns the defect with its attachments', async () => {
    repo.findById.mockResolvedValue(defect);
    await expect(controller.findOne('DEF-1')).resolves.toEqual(defect);
    expect(repo.findById).toHaveBeenCalledWith('DEF-1');
  });

  it('throws not found when the defect does not exist', async () => {
    repo.findById.mockResolvedValue(null);
    await expect(controller.findOne('NOPE')).rejects.toBeInstanceOf(NotFoundException);
  });
});
