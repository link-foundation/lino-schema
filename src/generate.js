const kind = (value) => {
  if (value === null) {
    return 'null';
  }
  if (Array.isArray(value)) {
    return 'array';
  }
  if (typeof value === 'number' && Number.isInteger(value)) {
    return 'integer';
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
  return { type: 'object', properties, required, additionalProperties: false };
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
