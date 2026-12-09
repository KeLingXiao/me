import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));

export function markdownFileReference(md: any) {
  md.core.ruler.after('block', 'markdown-file-reference', (state: any) => {
    for (const token of state.tokens) {
      if (
        token.type !== 'fence' ||
        token.info.trim().split(/\s+/)[0] !== 'markdown'
      )
        continue;
      const match = token.content.trim().match(/^!\[\]\(([^\r\n]+\.md)\)$/i);
      if (!match) continue;
      const reference = match[1].trim();
      if (/^[a-z][a-z\d+.-]*:/i.test(reference) || reference.startsWith('//'))
        continue;
      const source = state.env.realPath || state.env.path;
      // Content loaders also render snippets without a file context. Expand only
      // in the page renderer, where the article's real path is available.
      if (!source) continue;
      const target = path.resolve(
        reference.startsWith('/') ? root : path.dirname(source),
        reference.replace(/^\//, ''),
      );
      const relative = path.relative(root, target);
      if (relative.startsWith('..') || path.isAbsolute(relative))
        throw new Error(`文件引用超出站点目录：${reference}`);
      try {
        token.content = fs.readFileSync(target, 'utf8');
      } catch {
        throw new Error(`无法读取引用：${reference}（文章：${source}）`);
      }
      state.env.includes ||= [];
      state.env.includes.push(target.replace(/\\/g, '/'));
    }
  });
}
