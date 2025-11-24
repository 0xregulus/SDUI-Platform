export declare const uiSchemaJsonSchema: {
    readonly $schema: "http://json-schema.org/draft-07/schema#";
    readonly $id: "https://sdui.platform/schema/ui-schema.json";
    readonly type: "object";
    readonly additionalProperties: false;
    readonly required: readonly ["version", "screenId", "layout"];
    readonly properties: {
        readonly version: {
            readonly type: "string";
        };
        readonly schemaVersion: {
            readonly type: "string";
        };
        readonly screenId: {
            readonly type: "string";
        };
        readonly trackingId: {
            readonly type: "string";
        };
        readonly meta: {
            readonly type: "object";
            readonly additionalProperties: true;
        };
        readonly experiments: {
            readonly type: "object";
            readonly additionalProperties: true;
        };
        readonly dataBindings: {
            readonly type: "object";
            readonly additionalProperties: {
                readonly type: "object";
                readonly required: readonly ["endpoint"];
                readonly additionalProperties: true;
                readonly properties: {
                    readonly endpoint: {
                        readonly type: "string";
                    };
                    readonly method: {
                        readonly type: "string";
                        readonly enum: readonly ["GET", "POST"];
                    };
                    readonly headers: {
                        readonly type: "object";
                        readonly additionalProperties: {
                            readonly type: "string";
                        };
                    };
                    readonly params: {
                        readonly type: "object";
                        readonly additionalProperties: true;
                    };
                };
            };
        };
        readonly layout: {
            readonly $ref: "#/definitions/uiComponentNode";
        };
    };
    readonly definitions: {
        readonly uiComponentNode: {
            readonly type: "object";
            readonly required: readonly ["type"];
            readonly additionalProperties: false;
            readonly properties: {
                readonly id: {
                    readonly type: "string";
                };
                readonly type: {
                    readonly type: "string";
                    readonly enum: readonly ["screen", "section", "hero", "hero_compact", "button", "list", "list_v2", "tile", "banner", "card", "form", "input"];
                };
                readonly props: {
                    readonly type: "object";
                    readonly additionalProperties: true;
                };
                readonly data: {
                    readonly type: "object";
                    readonly additionalProperties: false;
                    readonly properties: {
                        readonly source: {
                            readonly type: "string";
                        };
                    };
                };
                readonly analytics: {
                    readonly type: "object";
                    readonly additionalProperties: false;
                    readonly properties: {
                        readonly screenEvent: {
                            readonly type: "string";
                        };
                        readonly componentEvent: {
                            readonly type: "string";
                        };
                    };
                };
                readonly children: {
                    readonly type: "array";
                    readonly items: {
                        readonly $ref: "#/definitions/uiComponentNode";
                    };
                };
            };
        };
    };
};
