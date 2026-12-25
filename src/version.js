/**
 * Single source of truth for the geo-check package version.
 */

import { readFileSync } from "node:fs";

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

export const VERSION = String(pkg.version || "2.0.0");
