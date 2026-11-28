# 公网发布指南（Public Web Deployment Guide）

原 ChatGPT Sites 私有托管链接属于工作区内部站点，会强制要求登录所属账号才能打开。

本计算器已升级为**纯前端静态站点**（无后端、无数据库依赖），已为你打包好静态文件：
- 静态输出目录：`out/`
- 一键上传压缩包：`outputs/jiangqiao-tennis-calculator-static.zip`

以下任选一种方式即可生成**任何人都可直接免登录打开的公网 HTTPS 链接**：

---

## 方式一：30 秒拖拽上传（无需命令行，最快）

### 1. Cloudflare Pages（全球访问快，免费 HTTPS，支持绑定自定义域名）
1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Pages** → **Direct Upload**。
2. 填写项目名称（如 `jiangqiao-tennis`）。
3. 将 `outputs/jiangqiao-tennis-calculator-static.zip`（或整个 `out/` 文件夹）拖入上传区，点击 **Deploy site**。
4. 立即获得公网链接：`https://jiangqiao-tennis.pages.dev`（中国大陆/微信可直接转发；若遇到 `pages.dev` 偶发慢或微信拦截，可在 **Custom domains** 绑定你自己的已备案域名）。

### 2. 腾讯云 EdgeOne Pages / Netlify Drop（国内微信分享推荐 EdgeOne）
- **腾讯云 EdgeOne Pages**（国内与海外访问极快，微信打开稳定）：在腾讯云控制台进入 EdgeOne Pages，新建项目选择「直接上传」，上传 `outputs/jiangqiao-tennis-calculator-static.zip` 或 `out/`。
- **Netlify Drop**：打开 [app.netlify.com/drop](https://app.netlify.com/drop)，把 `out/` 文件夹直接拖进去，5 秒生成公网 HTTPS 链接。

---

## 方式二：GitHub Pages 自动部署（适合长期更新）

仓库已自带工作流文件 `.github/workflows/deploy-pages.yml`：
1. 在 GitHub 新建一个仓库并推送本项目代码：
   ```bash
   git remote add github https://github.com/<你的用户名>/<仓库名>.git
   git push -u github main
   ```
2. 在 GitHub 仓库的 **Settings → Pages → Source** 中选择 **GitHub Actions**。
3. 每次推送代码后会自动构建并发布到 `https://<你的用户名>.github.io/<仓库名>/`。

---

## 方式三：Vercel / Cloudflare CLI 部署

### Vercel CLI
```bash
npm i -g vercel
vercel --prod
```
（构建命令填 `STATIC_EXPORT=1 npx next build`，输出目录填 `out`；或者不改配置直接用 Next.js 默认构建。）

### Cloudflare Wrangler CLI
```bash
npx wrangler login
npx wrangler pages deploy out --project-name jiangqiao-tennis
```

---

## 微信与团队分享提示
- 点击页面顶部的 **「复制分享链接」**，当前所有参数修改都会编码进 URL 查询参数，合伙人或教练打开链接即可看到完全一致的测算情景。
- 如需发送离线报告，可点击 **「打印 / PDF」** 生成干净的 A4 排版 PDF，或 **「导出 CSV」** 用 Excel 打开。
