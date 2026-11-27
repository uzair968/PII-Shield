import { z } from 'zod';

export const DETECTOR_KEYS = [
  'email',
  'phone',
  'ipv4',
  'pan',
  'aadhaar',
  'creditCard',
];

export const REDACTION_MODES = ['full', 'partial', 'pseudonym'];

const entityCountsSchema = z
  .object({
    email: z.number().int().min(0).max(1_000_000),
    phone: z.number().int().min(0).max(1_000_000),
    ipv4: z.number().int().min(0).max(1_000_000),
    pan: z.number().int().min(0).max(1_000_000),
    aadhaar: z.number().int().min(0).max(1_000_000),
    creditCard: z.number().int().min(0).max(1_000_000),
  })
  .strict();

export const createAuditSchema = z
  .object({
    fileName: z
      .string()
      .trim()
      .min(1, 'File name is required')
      .max(255, 'File name is too long')
      .refine((val) => !/[\r\n\0]/.test(val), 'Invalid characters in file name'),
    fileType: z.enum(['txt', 'csv', 'manual']),
    redactionMode: z.enum(REDACTION_MODES),
    typedLabels: z.boolean().default(false),
    policyName: z.string().trim().min(1).max(120).default('Custom Configuration'),
    totalCharacters: z.number().int().min(0).max(50_000_000),
    totalEntities: z.number().int().min(0).max(5_000_000),
    luhnBlockedCount: z.number().int().min(0).max(5_000_000),
    entityCounts: entityCountsSchema,
    enabledDetectors: z
      .array(z.enum(DETECTOR_KEYS))
      .min(1, 'At least one detector must be enabled')
      .max(DETECTOR_KEYS.length),
  })
  .strict();

const enabledDetectorsMapSchema = z
  .object({
    email: z.boolean(),
    phone: z.boolean(),
    ipv4: z.boolean(),
    pan: z.boolean(),
    aadhaar: z.boolean(),
    creditCard: z.boolean(),
  })
  .strict()
  .refine(
    (obj) => Object.values(obj).some(Boolean),
    'At least one detector must be enabled in a policy preset'
  );

export const createPresetSchema = z
  .object({
    name: z.string().trim().min(2, 'Preset name must be at least 2 characters').max(80),
    department: z
      .string()
      .trim()
      .min(2, 'Department must be at least 2 characters')
      .max(80),
    description: z.string().trim().max(300).default(''),
    redactionMode: z.enum(REDACTION_MODES),
    typedLabels: z.boolean().default(false),
    enabledDetectors: enabledDetectorsMapSchema,
  })
  .strict();
