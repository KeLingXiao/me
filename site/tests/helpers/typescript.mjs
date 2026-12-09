import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

export function loadTypeScript(file, environment) {
  const exports = {};
  const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  vm.runInNewContext(source, {...environment, exports});
  return exports;
}
