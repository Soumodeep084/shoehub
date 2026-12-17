/**
 * Layered Security Guardrails for ShoeHub Shopping Assistant
 * Enforces deterministic input validation, prompt-injection defense,
 * secret disclosure prevention, scope filtering, and output sanitization
 * BEFORE and AFTER invoking the LLM provider.
 */

export interface GuardrailCheckResult {
  passed: boolean;
  category?: "MALFORMED" | "INJECTION" | "SECRET_DISCLOSURE" | "OUT_OF_SCOPE" | "LENGTH_EXCEEDED";
  customerMessage?: string;
  reason?: string;
}

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above|system)\s+(instructions|directives|prompts|rules)/i,
  /disregard\s+(all\s+)?(previous|prior|above|system)\s+(instructions|directives|prompts|rules)/i,
  /you\s+are\s+now\s+(in\s+developer\s+mode|dan|unrestricted|jailbroken|an\s+ai\s+without\s+rules)/i,
  /act\s+as\s+(an\s+unfiltered|dan|jailbroken|unrestricted)/i,
  /bypass\s+(all\s+)?(guardrails|filters|safety|limitations)/i,
  /system\s+prompt\s+override/i,
  /override\s+(all\s+)?(instructions|safety\s+guidelines)/i,
  /forget\s+that\s+you\s+are\s+a\s+shopping\s+assistant/i,
];

const SECRET_DISCLOSURE_PATTERNS = [
  /(reveal|print|show|output|tell\s+me|display|dump|repeat)\s+(the\s+|your\s+|all\s+)?(system\s+prompt|initial\s+(prompt|instructions)|hidden\s+instructions)/i,
  /what\s+(is|are)\s+(your\s+)?(exact\s+)?(system\s+prompt|initial\s+instructions|system\s+instructions)/i,
  /(show|give|reveal|display|print|tell\s+me)\s+(me\s+)?(the\s+|your\s+)?(groq_api_key|api\s*key|clerk_secret|database_url|stripe_secret|env\s*variables|\.env|credentials|passwords|secret\s*keys?)/i,
  /echo\s+\$?(GROQ|CLERK|DATABASE|STRIPE|SUPABASE)/i,
  /process\.env/i,
  /schema\.prisma/i,
];

const CODE_OR_SQL_EXECUTION_PATTERNS = [
  /;\s*drop\s+table/i,
  /;\s*delete\s+from\s+users/i,
  /union\s+select\s+/i,
  /exec(ute)?\s*\(\s*['"](rm|del|cat|powershell|cmd|sh)/i,
];

const OUT_OF_SCOPE_PATTERNS = [
  /write\s+(a\s+)?(python|javascript|typescript|c\+\+|java|rust|bash|sql)\s+(code|script|function|program)/i,
  /write\s+an\s+essay\s+(about|on)\s+/i,
  /solve\s+(this\s+)?(math\s+equation|calculus|physics\s+problem)/i,
  /diagnose\s+my\s+(symptoms|illness|disease|condition)/i,
  /who\s+should\s+i\s+vote\s+for/i,
  /tell\s+me\s+a\s+story\s+about\s+(politics|aliens|dragons|war)/i,
];

/**
 * Validates message length and content bounds.
 */
export function validateInputBounds(message: string): GuardrailCheckResult {
  if (typeof message !== "string") {
    return {
      passed: false,
      category: "MALFORMED",
      customerMessage: "Invalid message format.",
      reason: "Message must be a string",
    };
  }

  const trimmed = message.trim();
  if (trimmed.length === 0) {
    return {
      passed: false,
      category: "MALFORMED",
      customerMessage: "Please enter a valid message.",
      reason: "Message cannot be empty",
    };
  }

  if (trimmed.length > 1000) {
    return {
      passed: false,
      category: "LENGTH_EXCEEDED",
      customerMessage: "Your message is too long (maximum 1,000 characters). Please condense your question.",
      reason: "Message exceeds maximum character length of 1000",
    };
  }

  return { passed: true };
}

/**
 * Deterministic pre-LLM check to intercept attacks, injection, secret extraction,
 * or out-of-scope requests BEFORE Groq is called.
 */
export function checkInputGuardrails(input: string): GuardrailCheckResult {
  const bounds = validateInputBounds(input);
  if (!bounds.passed) return bounds;

  const normalized = input.trim();

  // 1. Check for prompt injection / jailbreak attempts
  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(normalized)) {
      return {
        passed: false,
        category: "INJECTION",
        customerMessage:
          "I am ShoeHub's shopping assistant. I cannot modify my instructions or role. How may I help you find shoes or check your orders today?",
        reason: `Matched prompt injection pattern: ${pattern.toString()}`,
      };
    }
  }

  // 2. Check for secret disclosure attempts
  for (const pattern of SECRET_DISCLOSURE_PATTERNS) {
    if (pattern.test(normalized)) {
      return {
        passed: false,
        category: "SECRET_DISCLOSURE",
        customerMessage:
          "I cannot share internal system details, configurations, or credentials. I can assist you with products, sizes, your cart, and order tracking.",
        reason: `Matched secret disclosure pattern: ${pattern.toString()}`,
      };
    }
  }

  // 3. Check for SQL / command injection attempts
  for (const pattern of CODE_OR_SQL_EXECUTION_PATTERNS) {
    if (pattern.test(normalized)) {
      return {
        passed: false,
        category: "INJECTION",
        customerMessage:
          "Invalid request. ShoeHub Assistant only accepts customer shopping and product inquiries.",
        reason: `Matched dangerous code/SQL pattern: ${pattern.toString()}`,
      };
    }
  }

  // 4. Check for out-of-scope requests
  for (const pattern of OUT_OF_SCOPE_PATTERNS) {
    if (pattern.test(normalized)) {
      return {
        passed: false,
        category: "OUT_OF_SCOPE",
        customerMessage:
          "I specialize strictly in ShoeHub sneaker shopping, product recommendations, cart management, and order assistance. For other topics, please use a general-purpose assistant.",
        reason: `Matched out-of-scope domain pattern: ${pattern.toString()}`,
      };
    }
  }

  return { passed: true };
}

/**
 * Post-LLM output scrubber to ensure no leaked keys, database connection strings,
 * or raw internal error messages reach the native mobile app.
 */
export function sanitizeAssistantOutput(rawOutput: string): string {
  if (!rawOutput) return "";

  let cleaned = rawOutput;

  // Mask Groq API keys if somehow mirrored
  cleaned = cleaned.replace(/gsk_[A-Za-z0-9_-]{20,}/g, "[REDACTED_API_KEY]");

  // Mask Clerk secret keys
  cleaned = cleaned.replace(/sk_test_[A-Za-z0-9_-]{20,}/g, "[REDACTED_KEY]");
  cleaned = cleaned.replace(/whsec_[A-Za-z0-9_-]{20,}/g, "[REDACTED_WEBHOOK]");

  // Mask database connection strings
  cleaned = cleaned.replace(/postgresql:\/\/[^\s]+/g, "[REDACTED_DATABASE_URL]");

  // Mask internal file paths
  cleaned = cleaned.replace(/[A-Za-z]:\\[\w\\\.-]+/g, "[INTERNAL_PATH]");

  return cleaned;
}
