import ts from "typescript";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
export const endpoints = new Set();
function inspect(node) {
  if (ts.isCallExpression(node)) {
    const name = node.expression.getText();
    if (/^api\.(GET|POST|PATCH|DELETE)$/.test(name)) {
      assert.equal(node.getSourceFile().fileName, "src/data.ts", "Keep endpoint calls in src/data.ts");
      const path = node.arguments[0];
      assert.ok(ts.isStringLiteralLike(path), "API paths must be static");
      endpoints.add(name.slice(4) + " " + path.text.slice(1).replace("{id}", ":id"));
    }
    if (name.endsWith(".functions.invoke") || name === "fetch")
      throw Error("Use typed API transport: " + node.getText());
    if (name === "globalThis.fetch")
      assert.match(node.getSourceFile().fileName, /^src\/api\.ts$/);
  }
  ts.forEachChild(node, inspect);
}
for (const file of readdirSync("src", { recursive: true })
  .map((f) => "src/" + f)
  .filter(
    (p) =>
      !/(^|\/)(node_modules|dist|tests|\.git|ios)\//.test(p) &&
      /\.tsx?$/.test(p) &&
      !p.includes("vite.config"),
  )) {
  inspect(
    ts.createSourceFile(
      file,
      readFileSync(file, "utf8"),
      ts.ScriptTarget.Latest,
      true,
    ),
  );
}
assert.ok(endpoints.size);
