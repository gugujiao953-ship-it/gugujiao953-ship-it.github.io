# GitHub 个人主页

这个目录是一个可直接发布的静态个人主页，托管在 GitHub Pages：<https://gugujiao953-ship-it.github.io/>

## 当前内容

更新于 2026-12-31。个人主页保留原来的匿名展示方式，只链接到半步应用。

- 首页的半步卡片采用棋魂主题与打谱界面。当前正式版 v1.2.3，测试版 v1.2.3.1。
- 个人作品集位于 portfolio/，共 9 项。旧的 #project/banbu 继续打开六页精选。
- 完整案例入口为 portfolio/cases/banbu/，共 34 页。网页、简历和 PDF 同批发布。
- 更新时同步静态文件与 PDF，保留既有路径。文字和资产说明见 portfolio/使用说明.md。

## 使用方式

1. 仓库直接对应 GitHub Pages，`git push` 后 Actions 自动发布（约 40-60 秒生效）
2. 本地预览：`python -m http.server 8931` 后打开 <http://127.0.0.1:8931/>

## 约定

- 已主动隐藏：真实姓名、手机号等隐私信息
- 改配色：只动 `styles.css` 顶部 `:root` 变量；改文案：直接改 `index.html` 对应区块
