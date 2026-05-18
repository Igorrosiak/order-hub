import OpenAI from "openai";

export function createOpenAIClient(apiKey: string, timeoutMs: number) {
  return new OpenAI({
    apiKey,
    timeout: timeoutMs,
    maxRetries: 0, // controlamos retry manualmente no extractor
  });
}

export type OpenAIClient = ReturnType<typeof createOpenAIClient>;
