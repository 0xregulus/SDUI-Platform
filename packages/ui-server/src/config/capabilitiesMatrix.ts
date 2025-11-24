import { CapabilityMatrix } from "../services/capabilities";

// Capability matrix to ensure we only send supported components per platform/version.
export const capabilitiesMatrix: CapabilityMatrix = {
  list_v2: {
    ios: { minVersion: "2.1.0" },
    android: { minVersion: "2.1.0" },
    web: { minVersion: "1.0.0" }
  },
  form: {
    ios: { minVersion: "2.0.0" },
    android: { minVersion: "2.0.0" },
    web: { minVersion: "1.0.0" }
  }
};
