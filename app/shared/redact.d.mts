export function redact(text: unknown, opts?: { envValues?: string[] }): string
export function envValuesToMask(env: Record<string, string | undefined> | undefined): string[]
