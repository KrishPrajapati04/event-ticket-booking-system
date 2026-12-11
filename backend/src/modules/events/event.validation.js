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

const queryNumber = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() !== '' ? Number(value) : value),
  z.number().finite().min(0)
);

const searchDate = (endOfDay = false) => z.preprocess(
  (value) => {
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return `${value}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}Z`;
    }

    return value;
  },
  z.coerce.date()
);

export const searchEventSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    venue: z.string().trim().min(1).optional(),
    category: z.string().trim().min(1).optional(),
    startDate: searchDate().optional(),
    endDate: searchDate(true).optional(),
    minPrice: queryNumber.optional(),
    maxPrice: queryNumber.optional()
  })
  .strict()
  .superRefine((query, context) => {
    if (query.startDate && query.endDate && query.startDate > query.endDate) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['startDate'],
        message: 'startDate must not be after endDate.'
      });
    }

    if (query.minPrice !== undefined &&
        query.maxPrice !== undefined &&
        query.minPrice > query.maxPrice) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['minPrice'],
        message: 'minPrice must not be greater than maxPrice.'
      });
    }
  });

export const addSeatsSchema = z
  .object({
    seats: z
      .number()
      .int()
      .refine(Number.isSafeInteger, 'Seats must be a safe integer.')
      .positive('Seats must be greater than zero.')
  })
  .strict();
