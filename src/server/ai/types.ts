// The AI gateway abstracts every model provider behind one interface.
// Nothing outside src/server/ai should know which vendor served a request.

export type TaskKind = "research" | "analysis" | "content" | "reasoning" | "chat";

export type ProviderId =
  | "openai"
  | "anthropic"
  | "gemini"
  | "openrouter"
  | "groq"
  | "mistral"
  | "ollama"
  | "custom"
  | "mock";

export interface ChatTurn {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface GenerateOptions {
  maxTokens?: number;
  temperature?: number;
  /** Hint that the response must be a single JSON value. */
  json?: boolean;
}

export interface ProviderHandle {
  id: ProviderId;
  model: string;
  complete(messages: ChatTurn[], opts?: GenerateOptions): Promise<string>;
  stream(messages: ChatTurn[], opts?: GenerateOptions): AsyncGenerator<string, void, unknown>;
}

export interface ProviderConfig {
  id: ProviderId;
  apiKey?: string;
  baseUrl?: string;
  defaultModel: string;
}

export class AiGatewayError extends Error {
  constructor(
    message: string,
    public readonly attempts: { provider: string; model: string; error: string }[] = []
  ) {
    super(message);
    this.name = "AiGatewayError";
  }
}
