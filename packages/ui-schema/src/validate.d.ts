import { ErrorObject } from "ajv";
import { UISchema } from "./types";
export type ValidationResult = {
    valid: true;
    errors: undefined;
} | {
    valid: false;
    errors: ErrorObject[] | null | undefined;
};
export declare function validateUISchema(schema: UISchema): ValidationResult;
