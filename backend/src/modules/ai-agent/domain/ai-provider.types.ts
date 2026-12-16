export interface AiTextGenerationRequest {
  model?: string;
  promptVersion?: string;
  systemInstruction?: string;
  prompt: string;
  /**
   * Where the parts of `prompt` that repeat from call to call end, ascending.
   * A provider that can cache a prompt keeps everything up to each one.
   */
  cacheablePrefixLengths?: number[];
  /**
   * Pictures the model should look at alongside the prompt: https or data
   * URLs. `imageDetail` trades reading small text for cost; `low` is a fixed,
   * small charge per image.
   */
  images?: string[];
  imageDetail?: 'low' | 'high' | 'auto';
  temperature?: number;
  omitTemperature?: boolean;
  reasoningEffort?: 'minimal' | 'low' | 'medium' | 'high' | null;
  maxOutputTokens?: number;
  responseSchema?: Record<string, unknown>;
  timeoutMs?: number;
  /**
   * Ask for a picture back, from a model that draws. Its pictures arrive on
   * `images`; the text may then be empty.
   */
  outputImage?: { aspectRatio?: string };
}

export interface AiTextGenerationResult {
  text: string;
  provider: string;
  model: string;
  durationMs: number;
  /** Pictures the model drew, as data URLs, when `outputImage` was asked. */
  images?: string[];
  diagnostics?: Record<string, unknown>;
  usage?: {
    /** Every input token, the cached ones included. */
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
    /** Of `promptTokens`: written to the provider's prompt cache. */
    cacheCreationTokens?: number;
    /** Of `promptTokens`: read back from it. */
    cacheReadTokens?: number;
  };
}
