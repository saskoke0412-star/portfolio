# 建筑作品集在线翻页展示

线上地址：<https://saskoke0412-star.github.io/portfolio/>

基于 React、Vite 与 `react-pageflip` 的作品集阅读器。开发和构建前会将本项目上一级目录 `JPG格式` 内的页面按文件名数字顺序同步至 `public/pages`。

## 本地运行

```bash
npm install
npm run dev
```

浏览器通常会自动打开；也可以访问终端显示的本地地址（默认 `http://localhost:5173`）。

## 生产构建

```bash
npm run build
npm run preview
```

构建结果位于 `dist` 文件夹，可部署到任意静态网站托管服务。

## 更新作品集页面

把 JPG、PNG 或 WebP 图片放入上一级的 `JPG格式` 文件夹，保持文件名中数字顺序正确，然后重新执行 `npm run dev` 或 `npm run build`。也可单独运行：

```bash
npm run sync-pages
```

建议使用 1240×1754 或同等 A4 竖向比例图片。桌面端会以横向对页展示，移动端自动缩放并支持触摸翻页。
