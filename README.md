# RBMK 显示屏 · 下载站

**线上地址：https://baldih-bili.github.io/**

《RBMK 显示屏》（Minecraft 1.12.2 Forge 模组）的官方站点：两个版本线的发行版下载、
百科、署名说明，外加一个能真的打字的虚拟 RBMK 终端。

- 原版线：`jiezhirbmkmod` · TESR 渲染 · 支持连续倾斜吊装
- 重置版：`rbmkdisplay` · 零 TESR · 平铺安装

> 本作品基于 **节枝特效工具 JiezhiMod**（作者：树上的节枝 / jiezhi）二次创作，
> 不是原作者的作品。转载与二创请保留原作者署名，禁止商业使用。

---

## 页面

| 文件 | 内容 |
|---|---|
| `index.html` | 首页：两条产品线、收录一览、可交互终端 |
| `downloads.html` | 下载中心：模组切换 / 搜索 / 通道·性质·线路筛选 / 版本卡片 / 参数表 / 安装说明 |
| `wiki.html` | 百科：安装、绑定、四页屏幕、指令手册、阈值自动化、物品、FAQ |
| `wiki-rbmk.html` | RBMK 监视器（热图页读法、配色、多堆芯聚合、巡屏） |
| `wiki-rbmk1.html` | 重置版（零 TESR 架构、平铺安装、命名空间、迁移） |
| `credits.html` | 署名：原作者、二次创作范围、署名表、Tag↔标签对照、联系方式、文件策略 |
| `404.html` | 自定义错误页 |
| `mods.html` | 旧地址跳转（保留 `?mod=` 参数） |

旧的 `features / guide / screenshots / install / commands / faq / changelog / download / about`
全部保留为跳转页，书签不会失效。

## 目录

```text
.
├── *.html                 页面（纯静态，相对路径）
├── assets/
│   ├── css/style.css      全部样式（设计变量 / 组件 / 亮暗主题 / 终端）
│   ├── js/
│   │   ├── content.js     把 config 绑到 data-cfg 节点
│   │   ├── site.js        导航、滚动揭示、双版本卡片与安装步骤渲染
│   │   ├── i18n.js        8 语言切换 + 主题
│   │   ├── mods.js        标签判定、版本卡片、资料合并
│   │   ├── downloads.js   下载页筛选 / 搜索 / URL 状态
│   │   └── terminal.js    首页可交互终端（虚拟 14×14 反应堆）
│   └── data/              ← 由同步脚本生成（releases.json / latest.json / *.js）
├── data/
│   ├── config.json        全部文案与配置（站点唯一真相）
│   ├── config.js          ← 构建生成：window.__RBMK_CONFIG__
│   ├── releases.json      手工发布清单（优先级高于上游）
│   ├── releases.js        ← 构建生成：window.__RBMK_LOCAL__
│   └── i18n/*.json        7 份语言包（简体中文直接用 config.json）
├── public/downloads/      后台上传的 .jar，部署后映射到 /downloads/*
├── scripts/
│   ├── sync-releases.mjs  拉 GitHub + Gitee 发行版 → assets/data/*
│   ├── release-labels.mjs 标签判定规则（唯一权威实现）
│   ├── build.mjs          组装 dist/
│   ├── dev-server.mjs     零依赖本地预览
│   └── smoke-downloads.mjs 数据 / 标签 / 页面引用冒烟检查
├── admin-server.js        本地管理后台（零依赖，只监听 127.0.0.1）
├── admin/                 后台界面
├── .github/workflows/     每小时同步 + 构建（可选部署）
├── _headers               Cloudflare Pages 响应头（GitHub Pages 忽略）
└── package.json
```

## 本地开发

要求：Node.js 18+。

```bash
npm run dev      # 预览 http://127.0.0.1:4173（服务仓库根目录）
npm run sync     # 拉取 GitHub + Gitee 发行版（需要网络）
npm run build    # 组装 dist/（含生成 config.js / releases.js / latest.js / mods.js）
npm run smoke    # 数据与页面引用的冒烟检查
npm run admin    # 本地管理后台 http://127.0.0.1:8787
npm run preview  # 预览 dist/
```

同步脚本的令牌从环境变量读，不落盘：

```bash
GITHUB_TOKEN=... GITEE_TOKEN=... npm run sync
```

两个都不配也能跑（匿名请求），只是更容易被限流。

## 数据从哪来

发行版**不手工录入**，全部来自上游仓库：

| 来源 | 仓库 |
|---|---|
| Gitee | `baldih/jiezhi-and-baldih-rbmk-monitor`、`...-reset` |
| GitHub | `baldih-bili/jiezhi-and-baldih-rbmk-monitor`、`...-reset` |

同一个 Tag 在多个源存在时**合并成一张卡片**，卡片记录它在哪些源里有
（`platforms`），下载附件按当前选中的线路取；切换「自动 / Gitee / GitHub」
只影响取哪个附件，不会把版本过滤掉。

标签判定只看 Tag 与发行版标记：

| 条件 | 显示 |
|---|---|
| Tag 含 `-beta` / `-preview` | 测试版 / 预览版 |
| 其余 | 正式版 |
| 发行版标 `prerelease` | 至少算测试版 |
| Tag 或标题含 `hotfix` / `major` / `unstable`、`experimental` | 额外挂 紧急修复 / 重大更新 / 不稳定 |

## 多语言与主题

- 8 种语言：简体中文（基准）、繁體中文、English、日本語、한국어、Русский、Deutsch、Français
- 语言包是 `config.json` 的文案子集，加载后深合并覆盖，`data-cfg` 绑定不用改；
  切换走 `?lang=` 并写入 `localStorage`
- 主题：亮 / 暗两套变量，导航栏按钮切换，`<head>` 内联脚本避免刷新闪白；
  也可用 `?theme=light|dark` 直接指定
- 百科正文目前只有中文，其他语言进入时会显示一条提示

## 首页终端

`assets/js/terminal.js` 在首页跑一个虚拟反应堆：**14×14 共 196 根柱子、额定 3200 MW**，
带控制棒、氙毒化、蒸汽、给水、正空泡系数与干涸危机，1 秒一跳。

```text
help            指令列表
status          实时状态（温度 / 通量 / 蒸汽 / 氙 / 功率 / 空泡）
grid            14×14 热图
rods <0-100>    控制棒
start/shutdown  开机 / 停堆
scram           紧急停堆
watch ...       阈值规则（触发后真的停堆 / 告警 / 记审计）
void            正空泡系数
diagnose        本地逻辑树诊断（离线，不需要密钥）
demo void       演示正空泡反馈（约 22 秒后熔毁）
demo meltdown   演示熔毁：2 秒白光 → 淡出 → 站点复位
```

`?cmd=status;grid` 可预执行指令；`?demo=flash` 只预览熔毁白光。
**终端完全离线**：不接收任何 API 密钥，也不向任何服务发送读数。

## 部署

站点由 **GitHub Pages 直接服务仓库根目录**（`main` 分支 `/`），推上去 1～2 分钟生效。

`.github/workflows/deploy.yml` 每小时拉一次发行版快照并回写仓库，同时把构建产物
`dist/` 作为 artifact 上传；如果配了 Cloudflare 凭据，再额外推一份到 Cloudflare Pages
（项目名默认 `rbmk-hub`，可用仓库变量 `CLOUDFLARE_PROJECT_NAME` 覆盖）：

```text
Secrets:   CLOUDFLARE_API_TOKEN  /  CLOUDFLARE_ACCOUNT_ID
Variables: CLOUDFLARE_PROJECT_NAME（可选）
```

凭据没配时那一步只输出 warning 并跳过，工作流不会红叉。

## 约定

- **文件不转存**：下载按钮直连作者的 GitHub / Gitee 发行版附件，作者删了版本，按钮会跳回发布页。
- 唯一例外是 `public/downloads/`，给作者手工补传上游缺失的包（由本地后台上传，优先级最高）。

## 许可与署名

**授权范围（分两层，别混着理解）**

- **代码**（`src/**` 与站点脚本）：**MPL-2.0** —— 允许商用、修改、再分发；
  修改过的源文件需继续以 MPL-2.0 公开，未修改的文件可以与闭源代码组合。
- **名称、logo、贴图、文档**：**不在 MPL 覆盖范围内，保留所有权利** ——
  转载与二创请保留原作者署名，禁止把本项目的美术资源用于商业用途。

原文见站点「署名」页的授权行与下方说明。

**署名**

- 原作者：树上的节枝（jiezhi）· <https://space.bilibili.com/3494363348863838>
- 原作项目：节枝特效工具 JiezhiMod（DFC-Map-Creation-Tool）·
  <https://gitee.com/yi-sichen-jiezhi/DFC-Map-Creation-Tool>
- 本作品基于 JiezhiMod 二次创作，与原作者无隶属关系
