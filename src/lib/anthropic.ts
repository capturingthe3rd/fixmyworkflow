import Anthropic from "@anthropic-ai/sdk";

/**
 * Singleton Anthropic SDK client.
 * The SDK reads ANTHROPIC_API_KEY from the environment automatically.
 * All Managed Agents beta headers are set automatically on `client.beta.*` calls.
 */
export const anthropic = new Anthropic();
