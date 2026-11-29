import { readdirSync, readFileSync } from "node:fs";
import { relative, resolve, sep } from "node:path";
import ts from "typescript";
import { expect, it } from "vitest";

const root = process.cwd();
const shared = ["accessibility", "controls", "game", "playfield", "records", "settings", "storage"];
const config = ts.readConfigFile(resolve(root, "tsconfig.json"), ts.sys.readFile);
const { options } = ts.parseJsonConfigFileContent(config.config, ts.sys, root);

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = resolve(dir, entry.name);
    return entry.isDirectory() ? sources(file) : /\.(tsx?|mjs)$/.test(file) ? [file] : [];
  });
}

it("keeps all shared module imports, including type and lazy imports, independent of modes", () => {
  const violations: string[] = [];
  for (const file of [...shared.flatMap((owner) => sources(resolve(root, "src", owner))),
    resolve(root, "tests", "fixtures", "shared-playfield.tsx")]) {
    const text = readFileSync(file, "utf8");
    const imports = ts.preProcessFile(text, true, true).importedFiles;
    for (const { fileName } of imports) {
      const target = ts.resolveModuleName(fileName, file, options, ts.sys).resolvedModule?.resolvedFileName;
      if (target && relative(root, target).split(sep).slice(0, 2).join("/") === "src/modes") violations.push(`${file}: ${fileName}`);
    }
  }
  expect(violations).toEqual([]);
});

it("keeps named view declarations out of component bodies and excludes legacy source imports", () => {
  const violations: string[] = [];
  for (const file of sources(resolve(root, "src"))) {
    const text = readFileSync(file, "utf8");
    if (ts.preProcessFile(text, true, true).importedFiles.some(({ fileName }) => fileName.includes("features/endless-run"))) {
      violations.push(`legacy import: ${file}`);
    }
    if (!file.endsWith(".tsx")) continue;
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    for (const node of source.statements) {
      if ((ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node)) && /(?:Props|Config)$/.test(node.name.text)) {
        violations.push(`view-local props: ${file}: ${node.name.text}`);
      }
    }
  }
  expect(violations).toEqual([]);
});
