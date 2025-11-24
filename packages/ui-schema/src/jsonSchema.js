"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.uiSchemaJsonSchema = void 0;
const componentTypes_1 = require("./componentTypes");
exports.uiSchemaJsonSchema = {
    $schema: "http://json-schema.org/draft-07/schema#",
    $id: "https://sdui.platform/schema/ui-schema.json",
    type: "object",
    additionalProperties: false,
    required: ["version", "screenId", "layout"],
    properties: {
        version: { type: "string" },
        schemaVersion: { type: "string" },
        screenId: { type: "string" },
        trackingId: { type: "string" },
        meta: { type: "object", additionalProperties: true },
        experiments: { type: "object", additionalProperties: true },
        dataBindings: {
            type: "object",
            additionalProperties: {
                type: "object",
                required: ["endpoint"],
                additionalProperties: true,
                properties: {
                    endpoint: { type: "string" },
                    method: { type: "string", enum: ["GET", "POST"] },
                    headers: { type: "object", additionalProperties: { type: "string" } },
                    params: { type: "object", additionalProperties: true }
                }
            }
        },
        layout: { $ref: "#/definitions/uiComponentNode" }
    },
    definitions: {
        uiComponentNode: {
            type: "object",
            required: ["type"],
            additionalProperties: false,
            properties: {
                id: { type: "string" },
                type: { type: "string", enum: componentTypes_1.COMPONENT_TYPES },
                props: { type: "object", additionalProperties: true },
                data: {
                    type: "object",
                    additionalProperties: false,
                    properties: {
                        source: { type: "string" }
                    }
                },
                analytics: {
                    type: "object",
                    additionalProperties: false,
                    properties: {
                        screenEvent: { type: "string" },
                        componentEvent: { type: "string" }
                    }
                },
                children: {
                    type: "array",
                    items: { $ref: "#/definitions/uiComponentNode" }
                }
            }
        }
    }
};
