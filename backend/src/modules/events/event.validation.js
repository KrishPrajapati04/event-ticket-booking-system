import { z } from 'zod';

const priceSchema = z
  .number()
  .finite()
  .min(0)
  .refine((price) => Number(price.toFixed(2)) === price, {
    message: 'Ticket price must have at most two decimal places.'
  });

const httpUrlSchema = z
  .string()
  .url('Image URL must be a valid URL.')
  .refine(
    (value) => {
      try {
        return ['http:', 'https:'].includes(new URL(value).protocol);
      } catch {
        return false;
      }
    },
    { message: 'Image URL must use HTTP or HTTPS.' }
  );

export const createEventSchema = z
  .object({
    eventCode: z.string().trim().min(1, 'Event code is required.'),
    name: z.string().trim().min(1, 'Name is required.'),
    venue: z.string().trim().min(1, 'Venue is required.'),
    category: z.string().trim().min(1, 'Category is required.'),
    dateTime: z.coerce.date(),
    ticketPrice: priceSchema,
    seatsAvailable: z.number().int().min(0),
    imageUrl: httpUrlSchema.optional()
  })
  .strict();

export const updateEventSchema = z
  .object({
    eventCode: z.string().trim().min(1, 'Event code is required.').optional(),
    name: z.string().trim().min(1, 'Name is required.').optional(),
    venue: z.string().trim().min(1, 'Venue is required.').optional(),
    category: z.string().trim().min(1, 'Category is required.').optional(),
    dateTime: z.coerce.date().optional(),
    ticketPrice: priceSchema.optional(),
    imageUrl: httpUrlSchema.nullable().optional()
  })
  .strict()
  .refine((event) => Object.keys(event).length > 0, {
    message: 'At least one event field is required.'
  });
