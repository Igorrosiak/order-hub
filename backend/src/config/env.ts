import "dotenv/config";
import { z } from "zod";

const OpenAIKeySchema = z
  .string({ required_error: "OPENAI_API_KEY é obrigatória" })
  .min(1, "OPENAI_API_KEY não pode ser vazia")
  .refine((v) => !/^sk-\.\.\.$/.test(v), {
    message: "OPENAI_API_KEY está com o valor placeholder de .env.example",
  })
  .refine((v) => !/^(sk-dummy|sk-test|your-key|change-?me)/i.test(v), {
    message: "OPENAI_API_KEY parece ser um valor placeholder/teste",
  })
  .refine((v) => v.startsWith("sk-"), {
    message: "OPENAI_API_KEY deve começar com 'sk-'",
  });

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3001),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
    .default("info"),
  DB_PATH: z.string().min(1).default("./data/orders.db"),
  OPENAI_API_KEY: OpenAIKeySchema,
  OPENAI_MODEL: z.string().min(1).default("gpt-4o-mini"),
  OPENAI_TIMEOUT_MS: z.coerce.number().int().positive().default(15000),
  CORS_ORIGIN: z.string().min(1).default("http://localhost:5173"),
});

const parsed = EnvSchema.safeParse(process.env);
if (!parsed.success) {
  const fieldErrors = parsed.error.flatten().fieldErrors;
  console.error("\n❌ Variáveis de ambiente inválidas:\n");
  for (const [name, messages] of Object.entries(fieldErrors)) {
    if (!messages?.length) continue;
    console.error(`  ${name}:`);
    for (const m of messages) console.error(`    • ${m}`);
  }
  console.error(
    "\n👉 Copie o backend/.env.example para backend/.env e preencha OPENAI_API_KEY com uma chave válida (https://platform.openai.com/api-keys).\n",
  );
  process.exit(1);
}

export const env = parsed.data;
export type Env = z.infer<typeof EnvSchema>;
