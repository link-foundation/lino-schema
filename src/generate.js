const kind = (value) => {
  if (value === null) {
    return 'null';
  }
  if (Array.isArray(value)) {
    return 'array';
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new TypeError('Expected a finite JSON number');
    }
    return Number.isInteger(value) ? 'integer' : 'number';
  }
  if (!['object', 'string', 'boolean'].includes(typeof value)) {
    throw new TypeError('Expected a JSON value');
  }
  return typeof value;
};

const inferObject = (records) => {
  const fields = new Map();
  for (const record of records) {
    for (const [key, value] of Object.entries(record)) {
      if (!fields.has(key)) {
        fields.set(key, []);
      }
      fields.get(key).push(value);
    }
  }
  const required = [];
  const properties = Object.fromEntries(
    Array.from(fields, ([key, values]) => {
      if (values.length === records.length) {
        required.push(key);
      }
      return [key, infer(values)];
    })
  );
  const schema = {
    type: 'object',
    properties,
    required,
    additionalProperties: false,
  };
  // Both Ajv and the codec treat this JavaScript accessor specially in properties.
  if (fields.has('__proto__')) {
    schema.patternProperties = { '^__proto__$': properties['__proto__'] };
    delete properties['__proto__'];
  }
  return schema;
};

const infer = (values) => {
  const groups = new Map();
  for (const value of values) {
    const type = kind(value);
    if (!groups.has(type)) {
      groups.set(type, []);
    }
    groups.get(type).push(value);
  }
  if (groups.has('number')) {
    groups.delete('integer');
  }
  const choices = Array.from(groups, ([type, samples]) => {
    if (type === 'object') {
      return inferObject(samples);
    }
    if (type === 'array') {
      return { type, items: infer(samples.flat()) };
    }
    return { type };
  });
  if (!choices.length) {
    return {};
  }
  return choices.length === 1 ? choices[0] : { anyOf: choices };
};

export const generateSchema = (sample, ...more) => ({
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  ...infer([sample, ...more]),
});
