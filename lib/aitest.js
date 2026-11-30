// Action "ai_test": runs one AI use on a fake input, without writing anything. Used to fill ai-tests.md.
import { cleanInput, generateSentence } from './sentence.js';
import { HttpError } from './http.js';
import { classifyReport, triageInput } from './report.js';
import { extractRequest, extractInput } from './chat.js';

const READY = { sentence: true, report: true, chat: true };

export async function runAiTest(body) {
  if (Object.keys(body).some(k => k !== 'kind' && k !== 'input')) {
    throw new HttpError(400, 'bad_input', 'שדה לא מוכר בבקשה');
  }
  const { kind, input } = body;
  if (!READY[kind]) throw new HttpError(400, 'bad_kind', 'סוג בדיקה לא מוכר');
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    throw new HttpError(400, 'bad_input', 'חסר קלט לבדיקה');
  }

  if (kind === 'chat') {
    const message = String(input.message ?? '');
    const sent = extractInput(message);
    const result = await extractRequest(message);
    return { kind, sent: { message: sent.message }, output: result.output, request: result.request, valid: result.valid, reason: result.reason };
  }

  if (kind === 'report') {
    const sent = triageInput({ type: input.type, text: input.text, placeName: input.place, categoryLabel: input.category });
    const result = await classifyReport(sent);
    return { kind, sent, output: result.output, valid: result.valid, reason: result.reason };
  }

  const sent = cleanInput(input);
  const result = await generateSentence(sent);
  return { kind, sent, output: result.output, valid: result.valid, reason: result.reason };
}
