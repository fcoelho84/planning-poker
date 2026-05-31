import { z } from 'zod';

const envSchema = z.object({
  VITE_API_URL: z.string().url(),
  VITE_SOCKET_URL: z.string().url(),
  VITE_ROLL_ANIMATION_MS: z.coerce.number().int().positive(),
  VITE_DEFAULT_LOCALE: z.string().min(2),
  VITE_SUPPORTED_LOCALES: z.string().min(2),
  VITE_MAX_USERS: z.coerce.number().int().positive(),
  VITE_MAX_USERNAME_LENGTH: z.coerce.number().int().positive(),
  VITE_GOOGLE_ADS_CLIENT: z.string().optional(),
  VITE_GOOGLE_ADS_SLOT_HOME: z.string().optional(),
  VITE_GOOGLE_ADS_SLOT_ROOM: z.string().optional(),
});

export type FrontendEnv = z.infer<typeof envSchema> & {
  supportedLocales: string[];
};

function loadEnv(): FrontendEnv {
  const parsed = envSchema.safeParse(import.meta.env);

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid frontend environment variables:\n${issues}`);
  }

  const supportedLocales = parsed.data.VITE_SUPPORTED_LOCALES.split(',')
    .map((locale) => locale.trim())
    .filter((locale) => locale.length > 0);

  return {
    ...parsed.data,
    supportedLocales,
  };
}

export const env = loadEnv();
