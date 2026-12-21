# lino-schema

Write JSON Schema 2020-12 in Links Notation, infer schemas from JSON data and check model output. Install with `npm install lino-schema` on Node.js 22 or later. To try the source checkout, run `npm ci` and `node examples/schema.js`.

## Require a string verdict

The [verdict fixture](examples/verdict.lino) accepts `{"verdict":"pass"}`. Missing, non-string and extra fields fail.

```lino
(
  type "object"
  properties (
    verdict (
      type "string"
    )
  )
  required (
    "verdict"
  )
  additionalProperties false
)
```

This is the readable `lino-objects-codec` encoding of a JSON Schema. Keep the line breaks. A parenthesized object contains one key and value per line. Arrays contain values without keys, one per line. Quote strings, including type names. Write numbers, booleans and null without quotes. Use `()` for an empty array and parentheses on separate lines for an empty object. A root boolean is also a schema. Use the serializer for escaping and ambiguous keys. The parser also reads compact typed codec documents.

```js
import { readFileSync } from 'node:fs';
import { parseSchema, compileSchema } from 'lino-schema';

const text = readFileSync('examples/verdict.lino', 'utf8');
const schema = parseSchema(text); // also usable as tool parameters
const check = compileSchema(schema);
console.log(check({ verdict: 'pass' })); // { valid: true, diagnostics: [] }
console.log(check({ verdict: 0 }).diagnostics[0]);
// path "/verdict", keyword "type", message "must be string"
```

## Generate from a page or API response

Pass the JSON record from a page extractor or the result of `await response.json()`. Each argument is one complete sample. An array argument describes an array response.

```js
import {
  generateSchema,
  fromJSONSchema,
  toJSONSchema,
  validate,
} from 'lino-schema';

const page = { header: { title: 'News' }, items: ['story', 1, null] };
const api = { header: { title: 'Archive', year: 2026 }, items: [{ id: 2 }] };
const schema = generateSchema(page, api);
const notation = fromJSONSchema(schema);
console.log(validate(notation, page).valid); // true
console.log(toJSONSchema(notation)); // JSON Schema for a response format
```

Here `title` is required and `year` is optional. Generation merges objects at the same position, requires fields present in every such object and rejects undeclared fields. It pools array items, combines different types with `anyOf` and leaves items unconstrained if all arrays are empty. Null is a value distinct from an absent key. For a field named `__proto__`, use `patternProperties` with `^__proto__$` as the generator does, since the codec loses that literal object key. Inference describes observed types, so review the schema before using it as a contract.

## API

- `parseSchema(text)` and its alias `toJSONSchema(text)` decode and check a document and return a JSON Schema object or boolean.
- `fromJSONSchema(schema)` checks a JSON Schema and returns readable Links Notation.
- `generateSchema(sample, ...more)` returns a draft 2020-12 schema. Supply JSON values, with finite numbers and no cycles.
- `validate(schema, value)` checks a parsed JSON value and returns `{ valid, diagnostics }`. For repeated calls use `compileSchema(schema)` once and call the returned function on each value. Both accept notation or a JSON Schema. Values are never coerced.
- Invalid notation and schema compilation errors throw `SchemaError` with a `diagnostics` array. Each diagnostic has a JSON Pointer `path` (empty for the root), `keyword`, `message` and, when available, `schemaPath` and `params`. Missing and extra properties point to the containing object and identify the key in `params.missingProperty` or `params.additionalProperty`.

Validation uses synchronous Ajv 2020 with self-contained schemas. References must resolve within the document. Formats and unknown extension keywords are annotations. Compile trusted schemas and limit input sizes when processing external data. Some AI providers accept only a subset of JSON Schema.

The original `add`, `multiply` and `delay` exports remain available.

## Development

Run `npm test` and `npm run check`. See the [contribution guide](docs/CONTRIBUTING.md) for runtime checks and changesets. Released under the [Unlicense](LICENSE).
