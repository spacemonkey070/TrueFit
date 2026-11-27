import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import * as SecureStore from 'expo-secure-store';
import { z } from 'zod';

const KEY_NAME = 'anthropic-api-key';

export async function getApiKey() {
  return SecureStore.getItemAsync(KEY_NAME);
}

export async function setApiKey(key: string | null) {
  if (key) await SecureStore.setItemAsync(KEY_NAME, key.trim());
  else await SecureStore.deleteItemAsync(KEY_NAME);
}

const FoodEstimate = z.object({
  items: z.array(
    z.object({
      name: z.string(),
      portion: z.string(),
      calories: z.number(),
      protein_g: z.number(),
      carbs_g: z.number(),
      fat_g: z.number(),
    }),
  ),
  confidence: z.enum(['low', 'medium', 'high']),
  notes: z.string(),
});

export type FoodEstimate = z.infer<typeof FoodEstimate>;

const SYSTEM = `You estimate the nutrition of meals from photos for a calorie-tracking app.
List each distinct food or drink you can see as its own item, with a realistic portion size
(e.g. "1 cup", "6 oz", "2 slices") judged from plate size, utensils and packaging.
Give calories and macros for that portion. If something is ambiguous (oil, dressing, sauce,
hidden ingredients), assume a typical preparation and say what you assumed in notes.
If the photo shows no food, return an empty items list and explain in notes.
Keep notes to one or two short sentences.`;

/**
 * Sends a meal photo to Claude and returns an itemised calorie/macro estimate.
 * The user reviews and edits the result before anything is logged.
 */
export async function estimateFoodFromPhoto(
  base64Jpeg: string,
  hint?: string,
): Promise<FoodEstimate> {
  const apiKey = await getApiKey();
  if (!apiKey) throw new Error('Add your Anthropic API key in Settings to use photo estimates.');

  // The key lives in this device's secure storage and is only sent to Anthropic.
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });

  let response;
  try {
    response = await client.beta.messages.parse({
      model: 'claude-opus-5-5',
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low', format: betaZodOutputFormat(FoodEstimate) },
      system: SYSTEM,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: base64Jpeg } },
            {
              type: 'text',
              text: hint?.trim()
                ? `Estimate the calories in this meal. Extra context from me: ${hint.trim()}`
                : 'Estimate the calories in this meal.',
            },
          ],
        },
      ],
    });
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) {
      throw new Error('Your Anthropic API key was rejected. Check it in Settings.');
    }
    if (err instanceof Anthropic.RateLimitError) {
      throw new Error('Too many requests right now. Try again in a moment.');
    }
    if (err instanceof Anthropic.APIConnectionError) {
      throw new Error('Could not reach the estimation service. Check your connection.');
    }
    if (err instanceof Anthropic.APIError) {
      throw new Error(`Estimate failed (${err.status ?? 'error'}): ${err.message}`);
    }
    throw err;
  }

  if (response.stop_reason === 'refusal') {
    throw new Error("This photo couldn't be analyzed. Try another photo or enter it manually.");
  }
  if (!response.parsed_output) {
    throw new Error('The estimate came back incomplete. Try again or enter it manually.');
  }
  return response.parsed_output;
}
