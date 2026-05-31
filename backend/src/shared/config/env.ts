import { config } from 'dotenv';
import { resolve } from 'path';
import { z } from 'zod';

config({ path: resolve(__dirname, '../../../.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']),
  PORT: z.coerce.number().int().positive(),
  REDIS_URL: z.string().min(1),
  CORS_ORIGIN: z.string().min(1),
  ROLL_ANIMATION_MS: z.coerce.number().int().positive(),
  MAX_USERS: z.coerce.number().int().positive(),
  MAX_USERNAME_LENGTH: z.coerce.number().int().positive(),
  SOCKET_PATH: z.string().min(1),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment variables:\n${issues}`);
  }

  return parsed.data;
}

export const env = loadEnv();
