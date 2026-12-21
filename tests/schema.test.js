import { describe, it, expect } from 'test-anywhere';
import { readFileSync } from 'node:fs';
import { encodeCompact, decode } from 'lino-objects-codec';
import {
  compileSchema,
  fromJSONSchema,
  generateSchema,
  parseSchema,
  SchemaError,
  toJSONSchema,
  validate,
} from '../src/index.js';

const text = readFileSync(
  new globalThis.URL('../examples/verdict.lino', import.meta.url),
  'utf8'
);

describe('Links Notation schemas', () => {
  it('checks model output without coercion or dropping fields', () => {
    const check = compileSchema(text);
    expect(check({ verdict: 'pass' })).toEqual({
      valid: true,
      diagnostics: [],
    });
    expect(check({}).diagnostics[0].params.missingProperty).toBe('verdict');
    const result = check({ verdict: 1, extra: true });
    expect(result.valid).toBe(false);
    expect(result.diagnostics.map((d) => d.keyword).sort()).toEqual([
      'additionalProperties',
      'type',
    ]);
    expect(result.diagnostics.find((d) => d.keyword === 'type').path).toBe(
      '/verdict'
    );
  });
  it('reports malformed notation, invalid keywords and unresolved references', () => {
    for (const input of [
      '(',
      '',
      '(\n type "bad"\n)',
      { $ref: '#/$defs/missing' },
    ]) {
      let error;
      try {
        compileSchema(input);
      } catch (e) {
        error = e;
      }
      expect(error instanceof SchemaError).toBe(true);
      expect(error.diagnostics.length > 0).toBe(true);
    }
  });
  it('round trips draft 2020-12 tuples, references and boolean schemas', () => {
    const schema = {
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      $defs: { id: { type: 'integer' } },
      type: 'array',
      prefixItems: [{ $ref: '#/$defs/id' }],
      items: false,
    };
    const notation = fromJSONSchema(schema);
    expect(decode({ notation })).toEqual(schema);
    expect(toJSONSchema(notation)).toEqual(schema);
    expect(parseSchema(encodeCompact({ obj: schema }))).toEqual(schema);
    const check = compileSchema(notation);
    expect(check([1]).valid).toBe(true);
    expect(check([1, 2]).valid).toBe(false);
    expect(validate(fromJSONSchema(false), null).valid).toBe(false);
  });
  it('infers optional nested properties and unions from page records', () => {
    const a = {
      meta: { title: 'A' },
      rows: [1, null, { id: 1 }, { id: 2, name: 'B' }],
    };
    const b = { meta: { title: 'B', lang: 'en' }, rows: ['abc', 1.5] };
    const check = compileSchema(fromJSONSchema(generateSchema(a, b)));
    for (const value of [a, b, { ...a, rows: [{ id: 3 }, null, 'x', 2.5] }]) {
      expect(check(value).valid).toBe(true);
    }
    for (const rows of [
      [true],
      [{ name: 'missing' }],
      [{ id: 1, extra: null }],
    ]) {
      expect(check({ ...a, rows }).valid).toBe(false);
    }
    expect(check({ ...a, meta: {} }).diagnostics[0].path).toBe('/meta');
  });
  it('preserves reserved field names through inference and interchange', () => {
    const sample = { ['__proto__']: 3, 'a/b': true };
    const check = compileSchema(fromJSONSchema(generateSchema(sample)));
    expect(check(sample).valid).toBe(true);
    expect(check({ ...sample, ['__proto__']: false }).valid).toBe(false);
    expect(check({ ...sample, 'a/b': 1 }).diagnostics[0].path).toBe('/a~1b');
  });

  it('rejects samples that cannot describe JSON types', () => {
    for (const value of [undefined, Infinity, NaN, 1n]) {
      expect(() => generateSchema({ value })).toThrow();
    }
  });

  it('keeps empty arrays open and distinguishes null from missing', () => {
    const check = compileSchema(generateSchema({ a: [], b: null }));
    expect(check({ a: [true], b: null }).valid).toBe(true);
    expect(check({ a: [] }).valid).toBe(false);
  });
});
