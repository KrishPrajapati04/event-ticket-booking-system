import { z } from 'zod';

const bcryptMaxPasswordBytes = 72;

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long.')
  .refine(
    (password) => Buffer.byteLength(password, 'utf8') <= bcryptMaxPasswordBytes,
    'Password must not exceed 72 bytes.'
  );

export const registerSchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required.'),
    email: z.string().trim().email('A valid email is required.'),
    password: passwordSchema
  })
  .strict();

export const loginSchema = z
  .object({
    email: z.string().trim().email('A valid email is required.'),
    password: z.string().min(1, 'Password is required.')
  })
  .strict();
