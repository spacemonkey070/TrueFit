import Anthropic from '@anthropic-ai/sdk';

export type FoodEstimate = { name: string; calories: number };

// shortcut: the user's API key lives on the device and calls Claude directly.
// Fine for a personal app; move the call behind your own server before publishing to the stores.
export async function estimateCaloriesFromPhoto(apiKey: string, base64Jpeg: string): Promise<FoodEstimate> {
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
  const response = await client.beta.messages.create({
    model: 'claude-opus-5-5',
    max_tokens: 2000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: {
      effort: 'low',
      format: {
        type: 'json_schema',
        schema: {
          type: 'object',
          properties: {
            name: { type: 'string', description: 'Short description of the food and portion' },
            calories: { type: 'integer', description: 'Estimated total kcal for everything visible' },
          },
          required: ['name', 'calories'],
          additionalProperties: false,
        },
      },
    },
    messages: [
      {
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: base64Jpeg } },
          {
            type: 'text',
            text: 'Identify the food in this photo, estimate the portion size, and estimate total calories. If there is no food, set calories to 0.',
          },
        ],
      },
    ],
  });
  if (response.stop_reason === 'refusal') throw new Error('The photo could not be analyzed.');
  const text = response.content.find((b) => b.type === 'text');
  if (!text || text.type !== 'text') throw new Error('No estimate returned.');
  const parsed = JSON.parse(text.text) as FoodEstimate;
  return { name: String(parsed.name), calories: Math.max(0, Math.round(Number(parsed.calories) || 0)) };
}
