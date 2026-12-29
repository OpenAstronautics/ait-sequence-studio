# 开发与验证

桌面端使用 Windows x64、Rust MSVC 工具链、WebView2 和 Node.js，前端目录为 src。产品只依赖程序内置资源。示例和源代码不需要部署到运行环境。

## 构建

在解压后的项目根目录执行

```powershell
npm.cmd ci --ignore-scripts
npm.cmd run build
npm.cmd test
npm.cmd run test:ui
cargo test --locked --release --manifest-path src-tauri/Cargo.toml
cargo build --locked --release --manifest-path src-tauri/Cargo.toml
```

前端依赖由 package-lock.json 固定，公用组件位于 vendor，包来源记录在 src/libraries.json。src/build.cjs 也可以显式接受 vendor、React 模块、图标模块和 esbuild 模块四个目录。需要离线构建时应预先准备 npm 与 Cargo 的锁定依赖缓存。

构建输出位于 src-tauri/target/release/ait-sequence-studio.exe。发行时请使用默认 feature。smoke 是测试专用 Cargo feature，开启后会自动操作应用窗口并关闭。测试脚本位于 tests/native-smoke.js，记录写入临时目录下的 ait-studio-native-qa.log。

## 代码入口

- src/app.jsx 承载工作区、文件编辑、批量配对、指令映射和审阅工具。
- src/StudioMenus.jsx 在共享 MenuBar 内补充二级菜单。src/path-filter.mjs 处理路径筛选和原文高亮位置。src/studio11.css 包含新增的工作区样式。
- src/selection.mjs 实现独立于活动编辑器的多选和目录半选。
- src/io.js、src/codec.js、src/compare.js 处理文件、编码和差异。
- src/rulebook.cjs、src/completion.cjs 处理映射与内置词表。src/language-client.mjs 过滤补全中的替换范围及文本类型。
- src/platform.js 使用 AIT SDK 适配原生窗口、另存副本和语言服务。
- src-tauri/src/main.rs 处理窗口和原生另存。language.rs 管理 stdio 子进程。model.rs 限制模型请求只发到 IPv4 回环地址。
- tests/fixture-lsp.cjs 是合成测试服务，可用于验证外部接入。输入“温”时返回“温度复核”。此测试词条没有编入桌面程序的默认词表。
- tests/workbench.cjs 覆盖菜单、文件筛选、工具页、关于与窄窗口。tests/editor.cjs 使用独立的无头 Edge 实例。外部服务交互以模拟传输测试，Rust 测试另行覆盖真实 stdio 子进程和本机模拟 HTTP 服务。UI 测试可用 EDGE 环境变量指定浏览器程序。

当前验证用于开发预览，未针对专用内网格式、特定第三方语言服务器、真实模型效果、代码签名或安装部署做现场验收。
