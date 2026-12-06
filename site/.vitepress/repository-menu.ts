import {fileURLToPath} from 'node:url';
import {syncRepository} from './content/sync.ts';

// VitePress 配置入口：构建和热更新时同步仓库内容，导出导航菜单。
export const repositoryMenu = syncRepository(
  fileURLToPath(new URL('../../', import.meta.url)),
);
