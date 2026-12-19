/** Future provider boundary only. No implementation is registered or invoked in local advisory mode. */
export interface StructuredAiRequest<TSchema> {
  promptId: string;
  promptVersion: string;
  model: string;
  input: string;
  schema: TSchema;
  maxOutputTokens: number;
  timeoutMs: number;
}
export interface AiProvider {
  generateStructured<TSchema, TResult>(request: StructuredAiRequest<TSchema>): Promise<TResult>;
}
export type AiProviderConfiguration = { provider: 'disabled' | 'future-adapter'; model: string | null; maxAttempts: 1; maxInputCharacters: 1200; maxOutputTokens: number; timeoutMs: number };
export const LOCAL_AI_CONFIGURATION: AiProviderConfiguration = { provider: 'disabled', model: null, maxAttempts: 1, maxInputCharacters: 1200, maxOutputTokens: 0, timeoutMs: 0 };
