import Groq from "groq-sdk";

let groqInstance: Groq | null = null;

export function getGroqClient(): Groq {
  if (groqInstance) return groqInstance;

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error("GROQ_API_KEY is not configured in server environment variables");
  }

  groqInstance = new Groq({ apiKey });
  return groqInstance;
}

export const GROQ_MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-20b";