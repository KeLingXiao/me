import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const extensions = [
  '.ts',
  '.tsx',
  '.mts',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.json',
  '.vue',
  '.css',
];
const languages: Record<string, string> = {mts: 'ts', mjs: 'js', cjs: 'js'};

function allowedPath(file: string, repository: string) {
  const relative = path.relative(repository, file);
  return (
    !path.isAbsolute(relative) &&
    !relative.startsWith('..') &&
    !relative
      .split(path.sep)
      .some((part) => part.startsWith('.') || part === 'node_modules')
  );
}

// Both embedded snippets and imports use the same file and repository checks.
export function resolveSourceFile(
  file: string,
  repository: string,
): string | null {
  if (
    !allowedPath(file, repository) ||
    !extensions.includes(path.extname(file)) ||
    !fs.existsSync(file) ||
    !fs.statSync(file).isFile()
  )
    return null;
  const real = fs.realpathSync(file);
  return allowedPath(real, repository) ? real : null;
}

// Pure syntax inspection: no file IO, Markdown renderer or browser dependencies.
export function localImports(source: string, filename: string): string[] {
  const imports = new Set<string>();
  const add = (node: ts.Node | undefined) => {
    if (node && ts.isStringLiteral(node) && /^(\.\/|\.\.\/)/.test(node.text))
      imports.add(node.text);
  };
  const walk = (node: ts.Node) => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node))
      add(node.moduleSpecifier);
    if (
      ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) &&
          node.expression.text === 'require'))
    )
      add(node.arguments[0]);
    ts.forEachChild(node, walk);
  };
  walk(ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true));
  return [...imports];
}

function resolveImport(specifier: string, owner: string, repository: string) {
  const base = path.resolve(path.dirname(owner), specifier);
  const candidates = [
    base,
    ...extensions.map((ext) => base + ext),
    ...extensions.map((ext) => path.join(base, 'index' + ext)),
  ];
  if (/\.[cm]?js$/.test(base))
    candidates.push(base.replace(/\.[cm]?js$/, '.ts'));
  for (const candidate of candidates) {
    const file = resolveSourceFile(candidate, repository);
    if (file) return {file, target: candidate};
  }
  return null;
}

export interface ImportedFile {
  name: string;
  language: string;
  source: string;
  path: string;
}

export function importedFiles(
  source: string,
  owner: string,
  repository: string,
): ImportedFile[] {
  const files: ImportedFile[] = [];
  const seen = new Set<string>();
  if (fs.existsSync(owner)) seen.add(fs.realpathSync(owner));
  const visit = (code: string, from: string) => {
    for (const specifier of localImports(code, from)) {
      const resolved = resolveImport(specifier, from, repository);
      if (!resolved || seen.has(resolved.file)) continue;
      const {file} = resolved;
      seen.add(file);
      const content = fs.readFileSync(file, 'utf8');
      const extension = path.extname(file).slice(1);
      files.push({
        name: path
          .relative(path.dirname(owner), resolved.target)
          .split(path.sep)
          .join('/'),
        language: languages[extension] || extension,
        source: content,
        path: file,
      });
      visit(content, file);
    }
  };
  visit(source, owner);
  return files;
}
