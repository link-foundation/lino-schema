/**
 * Adds two numbers
 * @param a - First number
 * @param b - Second number
 * @returns Sum of a and b
 */
export declare const add: (a: number, b: number) => number;

/**
 * Multiplies two numbers
 * @param a - First number
 * @param b - Second number
 * @returns Product of a and b
 */
export declare const multiply: (a: number, b: number) => number;

/**
 * Delays execution for specified milliseconds
 * @param ms - Milliseconds to wait
 * @returns Promise that resolves after the delay
 */
export declare const delay: (ms: number) => Promise<void>;

export type JSONSchema = boolean | Record<string, unknown>;
export interface Diagnostic {
  path: string;
  keyword: string;
  message: string;
  schemaPath?: string;
  params?: Record<string, unknown>;
}
export interface ValidationResult {
  valid: boolean;
  diagnostics: Diagnostic[];
}
export declare class SchemaError extends SyntaxError {
  constructor(message: string, diagnostics: Diagnostic[], cause?: unknown);
  diagnostics: Diagnostic[];
}
export declare function parseSchema(notation: string): JSONSchema;
export { parseSchema as toJSONSchema };
export declare function fromJSONSchema(schema: JSONSchema): string;
export declare function generateSchema(
  sample: unknown,
  ...more: unknown[]
): Record<string, unknown>;
export declare function compileSchema(
  schema: JSONSchema | string
): (value: unknown) => ValidationResult;
export declare function validate(
  schema: JSONSchema | string,
  value: unknown
): ValidationResult;
