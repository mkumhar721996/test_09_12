import { BadRequestException } from '@nestjs/common';
import { ContactDetails } from './employees.repository';

const ALLOWED = ['phone', 'personalEmail', 'address'];
const MAX = { phone: 40, personalEmail: 254, address: 500 };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Accepts exactly { phone, personalEmail, address }; anything else is a 400.
export function parseContactUpdate(body: unknown): ContactDetails {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new BadRequestException('Body must be an object');
  }
  const input = body as Record<string, unknown>;
  const unknown = Object.keys(input).filter((key) => !ALLOWED.includes(key));
  if (unknown.length > 0) {
    throw new BadRequestException(`Unknown fields: ${unknown.join(', ')}`);
  }
  for (const key of ALLOWED) {
    const value = input[key];
    if (typeof value !== 'string') throw new BadRequestException(`${key} must be a string`);
    if (value.length > MAX[key as keyof typeof MAX]) {
      throw new BadRequestException(`${key} is too long`);
    }
  }
  const personalEmail = (input.personalEmail as string).trim();
  if (!EMAIL.test(personalEmail)) throw new BadRequestException('personalEmail is not a valid email');
  return {
    phone: (input.phone as string).trim(),
    personalEmail,
    address: (input.address as string).trim(),
  };
}
