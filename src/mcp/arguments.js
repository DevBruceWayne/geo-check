/** Only argument errors are mapped to JSON-RPC invalid params. */
export class InvalidToolArguments extends Error {}

export function requireString(input, key) {
  if (!input[key] || typeof input[key] !== "string") {
    throw new InvalidToolArguments(`Parameter '${key}' is required.`);
  }
}
