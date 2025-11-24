"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateUISchema = validateUISchema;
const ajv_1 = __importDefault(require("ajv"));
const ajv_formats_1 = __importDefault(require("ajv-formats"));
const jsonSchema_1 = require("./jsonSchema");
const ajv = new ajv_1.default({ allErrors: true, strict: false });
(0, ajv_formats_1.default)(ajv);
const validateFn = ajv.compile(jsonSchema_1.uiSchemaJsonSchema);
function validateUISchema(schema) {
    const valid = validateFn(schema);
    return valid
        ? { valid: true, errors: undefined }
        : { valid: false, errors: validateFn.errors };
}
