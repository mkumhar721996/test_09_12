import { BadRequestException } from '@nestjs/common';
import { DEFECT_PRIORITIES, DEFECT_SEVERITIES, NewDefect } from './defect.types';

type Body = Record<string, unknown>;

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

function optionalOf(body: Body, key: string, allowed: readonly string[], errors: Record<string, string>) {
  const value = body[key];
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string' || !allowed.includes(value)) {
    errors[key] = `${key} must be one of ${allowed.join(', ')}.`;
    return null;
  }
  return value;
}

/** Trims and checks a create-defect body; the API is the authority on what is required. */
export function validateNewDefect(input: unknown): NewDefect {
  const body: Body = typeof input === 'object' && input !== null ? (input as Body) : {};
  const title = text(body.title);
  const description = text(body.description);
  const project = text(body.project);
  const component = text(body.component);

  const fieldErrors: Record<string, string> = {};
  if (!title) fieldErrors.title = 'Title is required.';
  if (!description) fieldErrors.description = 'Description is required.';
  if (!project || !component) fieldErrors.component = 'Project / component is required.';
  const severity = optionalOf(body, 'severity', DEFECT_SEVERITIES, fieldErrors);
  const priority = optionalOf(body, 'priority', DEFECT_PRIORITIES, fieldErrors);

  if (Object.keys(fieldErrors).length > 0) {
    throw new BadRequestException({ message: 'The defect was not created.', fieldErrors });
  }
  return { title, description, project, component, severity, priority };
}
