import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { z } from "zod";
import { schemaRegistry } from "../src/ontology.js";

const outputPath = resolve(process.cwd(), "product", "contracts.v0.1.json");
const schemas: Record<string, unknown> = {};

for (const [name, schema] of Object.entries(schemaRegistry)) {
  schemas[name] = z.toJSONSchema(schema, { target: "draft-7" });
}

const payload = {
  $schema: "https://json-schema.org/draft-07/schema#",
  title: "Jingmoto Workbench v0.1 Contracts",
  description: "Generated from packages/core/src/ontology.ts; single source of truth for v0.1 object contracts.",
  version: "0.1.0",
  generatedAt: new Date().toISOString(),
  schemas
};

mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, JSON.stringify(payload, null, 2) + "\n", "utf8");
console.log(`Wrote ${outputPath}`);
