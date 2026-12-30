// Thin text-model wrapper. The Bedrock client and the Converse command class are injected, so tests use mocks.
export const NOVA_LITE_MODEL_ID = 'jp.amazon.nova-2-lite-v1:0'

export function createConverseModel({ client, Command, modelId = NOVA_LITE_MODEL_ID, temperature = 0.2 }) {
  if (!client || !Command) throw new Error('client and Command are required')
  return {
    modelId,
    async complete({ system, prompt, maxTokens = 4096 }) {
      const res = await client.send(new Command({
        modelId,
        system: [{ text: system }],
        messages: [{ role: 'user', content: [{ text: prompt }] }],
        inferenceConfig: { maxTokens, temperature },
      }))
      const text = res?.output?.message?.content?.map((c) => c.text ?? '').join('')
      if (typeof text !== 'string' || text.trim() === '') throw new Error('Model returned no text')
      return text
    },
  }
}

/** Extracts a JSON value from model output that may be wrapped in a code fence or prose. */
export function parseJsonOutput(text) {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/.exec(text)
  const body = (fenced ? fenced[1] : text).trim()
  const start = body.search(/[[{]/)
  if (start < 0) throw new Error('No JSON in model output')
  const open = body[start]
  const end = body.lastIndexOf(open === '{' ? '}' : ']')
  if (end <= start) throw new Error('No JSON in model output')
  return JSON.parse(body.slice(start, end + 1))
}
