import Ajv, { ErrorObject } from "ajv";
import addFormats from "ajv-formats";
import { UISchema } from "./types";
import { uiSchemaJsonSchema } from "./jsonSchema";

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);
const validateFn = ajv.compile<UISchema>(uiSchemaJsonSchema);

export type ValidationResult =
  | { valid: true; errors: undefined }
  | { valid: false; errors: ErrorObject[] | null | undefined };

export function validateUISchema(schema: UISchema): ValidationResult {
  const valid = validateFn(schema);
  return valid
    ? { valid: true, errors: undefined }
    : { valid: false, errors: validateFn.errors };
}
