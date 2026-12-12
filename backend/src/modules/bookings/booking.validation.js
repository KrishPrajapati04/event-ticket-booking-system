import { z } from 'zod';

export const createBookingSchema = z
  .object({
    tickets: z
      .number()
      .int()
      .refine(Number.isSafeInteger, 'Tickets must be a safe integer.')
      .positive('Tickets must be greater than zero.')
  })
  .strict();
