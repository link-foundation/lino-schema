import { readFileSync } from 'node:fs';
import {
  compileSchema,
  fromJSONSchema,
  generateSchema,
  toJSONSchema,
} from 'lino-schema';

const text = readFileSync(
  new globalThis.URL('./verdict.lino', import.meta.url),
  'utf8'
);
const check = compileSchema(text);
console.log(check({ verdict: 'accepted' }));
console.log(check({ verdict: 42, extra: true }));

// A page record and a later API response with an optional subtitle.
const page = { header: { title: 'News' }, items: [1, 'headline', null] };
const response = {
  header: { title: 'Events', subtitle: 'June' },
  items: [{ id: 2 }],
};
const notation = fromJSONSchema(generateSchema(page, response));
console.log(notation);
const schema = toJSONSchema(notation);
console.log(compileSchema(schema)(page));
