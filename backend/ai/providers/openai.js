import { UserError } from '../../errors.js';
import { responseSchema } from '../response.js';
import { estimateCost } from '../pricing.js';
function simplify(schema) {
  const result = {};
  for (const key of ['type', 'properties', 'required', 'additionalProperties', 'enum', 'items'])
    if (schema[key] !== undefined)
      result[key] =
        key === 'properties'
          ? Object.fromEntries(Object.entries(schema[key]).map(([k, v]) => [k, simplify(v)]))
          : key === 'items'
            ? simplify(schema[key])
            : schema[key];
  if (result.enum && !result.type) result.type = 'string';
  return result;
}
export const openAiSchema = simplify(responseSchema);
export function openAiBody({ model, instructions, input }) {
  return {
    model,
    instructions,
    input: JSON.stringify(input),
    text: {
      format: { type: 'json_schema', name: 'teacher_review', schema: openAiSchema, strict: true },
    },
    store: false,
  };
}
function httpError(status, detail = '') {
  const error = new UserError(
    (status === 401
      ? 'Võti on vale või tühistatud'
      : status === 429
        ? 'Päringute limiit on ületatud või OpenAI kontol on raha otsas'
        : status >= 500
          ? 'OpenAI teenus pole ajutiselt saadaval'
          : status === 404
            ? 'Mudel pole saadaval. Kontrollige nime ja ligipääsu OpenAI kontol.'
            : 'OpenAI lükkas päringu tagasi. Kontrollige mudelit ja selle struktureeritud vastuse tuge.') +
      (detail ? ` OpenAI vastus: ${detail}` : ''),
  );
  error.status = status;
  return error;
}
export function createOpenAiProvider(key, fetchImpl = globalThis.fetch) {
  async function request(url, options) {
    let response;
    try {
      response = await fetchImpl(url, {
        ...options,
        redirect: 'error',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      });
    } catch {
      if (options.signal?.aborted) throw options.signal.reason;
      throw new UserError('OpenAI-ga puudub ühendus');
    }
    if (!response.ok) {
      // Пояснение OpenAI (например, о неподдерживаемой схеме) помогает понять причину отказа.
      // Ключ из текста вырезается, длина ограничена.
      let detail = '';
      try {
        const body = await response.json();
        if (typeof body?.error?.message === 'string')
          detail = body.error.message.split(key).join('[VÕTI PEIDETUD]').slice(0, 300);
      } catch {
        // Тело без JSON — оставляем общее сообщение.
      }
      throw httpError(response.status, detail);
    }
    return response;
  }
  return {
    async check(signal) {
      await request('https://api.openai.com/v1/models', { method: 'GET', signal });
      return {
        message:
          'Ühendus OpenAI-ga on kontrollitud. Valitud mudeli kättesaadavust kontrollitakse käivitamisel.',
      };
    },
    async review({ signal, ...params }) {
      const response = await request('https://api.openai.com/v1/responses', {
        method: 'POST',
        signal,
        body: JSON.stringify(openAiBody(params)),
      });
      let data;
      try {
        data = await response.json();
      } catch {
        if (signal?.aborted) throw signal.reason;
        throw new UserError('OpenAI tagastas loetamatu vastuse.');
      }
      if (data.status === 'incomplete')
        throw new UserError('OpenAI ei lõpetanud vastust (incomplete).');
      const content = (data.output ?? [])
        .filter((o) => o.type === 'message')
        .flatMap((o) => o.content ?? []);
      if (content.some((c) => c.type === 'refusal') || data.refusal)
        throw new UserError('OpenAI mudel keeldus kontrolli tegemast.');
      if (data.status && data.status !== 'completed')
        throw new UserError('OpenAI ei lõpetanud kontrolli.');
      let text =
        data.output_text ??
        content
          .filter((c) => c.type === 'output_text')
          .map((c) => c.text)
          .join('');
      if (typeof text !== 'string' || !text)
        throw new UserError('OpenAI ei tagastanud vastuse teksti.');
      // Защита от случайного отражения секрета тестовым или ошибочным ответом.
      text = text.split(key).join('[VÕTI PEIDETUD]');
      const inputTokens = data.usage?.input_tokens,
        outputTokens = data.usage?.output_tokens;
      if (
        !Number.isInteger(inputTokens) ||
        inputTokens < 0 ||
        !Number.isInteger(outputTokens) ||
        outputTokens < 0
      )
        throw new UserError('OpenAI ei tagastanud korrektset tokenite kulu.');
      return {
        text,
        usage: {
          inputTokens,
          outputTokens,
          estimatedCost: estimateCost(params.model, inputTokens, outputTokens),
        },
      };
    },
  };
}
