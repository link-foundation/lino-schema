import Ajv2020 from 'ajv/dist/2020.js';
import { decode, encode } from 'lino-objects-codec';

export class SchemaError extends SyntaxError {
  constructor(message, diagnostics, cause) {
    super(message, { cause });
    this.name = 'SchemaError';
    this.diagnostics = diagnostics;
  }
}

const diagnostics = (errors) =>
  errors.map(({ instancePath, schemaPath, keyword, message, params }) => ({
    path: instancePath,
    schemaPath,
    keyword,
    message,
    params,
  }));

const failure = (keyword, cause) =>
  new SchemaError(
    cause.message,
    [{ path: '', keyword, message: cause.message }],
    cause
  );

const read = (notation) => {
  try {
    return decode({ notation });
  } catch (error) {
    throw failure('syntax', error);
  }
};

const prepare = (input) => {
  const schema = typeof input === 'string' ? read(input) : input;
  if (
    typeof schema !== 'boolean' &&
    (!schema || typeof schema !== 'object' || Array.isArray(schema))
  ) {
    throw failure(
      'schema',
      new TypeError('Expected a schema object or boolean')
    );
  }
  // Isolate resources so two clients may use the same $id independently.
  const ajv = new Ajv2020({
    allErrors: true,
    strict: false,
    strictNumbers: true,
    ownProperties: true,
    validateFormats: false,
  });
  try {
    if (!ajv.validateSchema(schema)) {
      throw new SchemaError(ajv.errorsText(), diagnostics(ajv.errors));
    }
    const check = ajv.compile(schema);
    if (check.$async) {
      throw new TypeError('Asynchronous schemas are unsupported');
    }
    return { schema, check };
  } catch (error) {
    if (error instanceof SchemaError) {
      throw error;
    }
    throw failure('schema', error);
  }
};

export const parseSchema = (notation) => prepare(notation).schema;
export const toJSONSchema = parseSchema;
export const fromJSONSchema = (schema) =>
  encode({ obj: prepare(schema).schema });

export const compileSchema = (input) => {
  const { check } = prepare(input);
  return (value) => {
    const valid = check(value);
    return { valid, diagnostics: valid ? [] : diagnostics(check.errors) };
  };
};

export const validate = (schema, value) => compileSchema(schema)(value);
