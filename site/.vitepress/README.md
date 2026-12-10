# Site 目录与职责

站点保持一个 VitePress 应用，按实际功能组织代码，不为尚未出现的扩展增加分层。

- `config.mts`：显式同步内容并组装 VitePress 配置。
- `sidebar.ts`：根据菜单数据生成导航，不在导入时扫描或写文件。
- `plugins/`：Markdown 与开发服务适配；具体解析和文件处理委托给 `content/`。
- `content/`：仓库扫描、Markdown 转换、源码解析、图片处理、缓存与产物输出。仅在 Node 构建环境使用。
- `shared/`：构建和浏览器共同使用的纯函数、类型与分类数据，不引入 Node 文件系统、Vue 或 DOM。
- `theme/Layout.vue`：页面组合与阅读工具事件连接。
- `theme/features/reader/`：阅读、预览、学习记录；阅读跟踪和偏好分别由 composable 管理。
- `theme/features/code/`：源码标签、编辑器、运行沙箱与专用 Worker；文件草稿由 `use-code-files.ts` 管理。
- `theme/features/code/execution.ts`：执行生命周期和唯一结束入口；通过窄接口接收沙箱创建与编译能力，返回统一结果，组件和批量测试直接等待 Promise。
- `theme/features/diagrams/`：Mermaid 展示、播放与尺寸控制。
- `theme/features/graph/`：知识图谱布局和交互。
- `theme/features/home/`：首页与星系；交互绑定、控制器、布局和渲染器职责分开。
- `theme/components/`：多个页面或功能共用的展示组件。
- `theme/styles/`：站点基础样式及跨功能的 VitePress 覆盖样式。
- `theme/*.data.mts`：VitePress 构建数据入口，浏览器只消费其发布数据。
- `theme/worker-client.ts`：`WorkerTaskClient` 实例持有一个惰性 Worker、请求队列与空闲计时器，公开 `request()`、`dispose()`；仅依赖消息和终止接口，不依赖 Vue。编译与高亮分别拥有自己的实例，在模块热替换时释放资源。
- `theme/clipboard.ts`：浏览器公共复制能力；功能特有的行为仍留在功能目录。

依赖方向：框架适配和 UI 可以依赖具体功能、内容处理或公共契约；`content/` 不依赖前端主题，`shared/` 不依赖其他层。功能内的 CSS 和 Worker 就近放置，不单独建立全站 Worker 业务层。

`site/scripts/` 保留构建和检查命令入口，行为测试与样例在 `site/tests/`。同步测试使用独立临时仓库，不修改开发工作区的生成文件。

常用命令：`pnpm docs:dev`、`pnpm docs:check`、`pnpm docs:build`、`pnpm docs:verify`、`pnpm format:check`。

`site/notes/`、`.vitepress/generated/`、`.vitepress/cache/`、`.vitepress/dist/` 和生成的 `public/data/`、`public/optimized-images/` 都是产物，不手工修改。

修改内容转换规则时同步维护缓存依赖；文件支持范围由 `content/file-types.ts` 统一提供。公共方法应有实际复用点，不为相似但独立变化的代码强行增加抽象。

链接解析由 `content/reference-resolver.ts` 的有序函数规则处理，返回链接、替代文字或图片输出；`content/markdown.ts` 只负责 Markdown 和 HTML 格式适配。新规则加入组合入口，已有解析规则和两种输出适配无需跟随修改。

执行器的不同运行时必须遵守同一消息与终止契约，成功、失败、取消和超时都只结算一次。运行时、编译器和 UI 分别负责各自能力；不通过继承模拟并不支持的能力，也不为未开放的语言建立执行策略。

有独立状态与资源生命周期的功能可以用类封装，例如 Worker 任务客户端与星系控制器。类按实例管理资源、隐藏可变状态，通过组合接入具体实现；纯计算、链接规则和 Vue composable 保持函数组织，不为统一写法增加类或继承层级。共享 Worker 的释放由拥有它的模块负责，单个编辑器卸载只取消自己的请求，避免影响其他编辑器。
