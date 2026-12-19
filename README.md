# Prompt Studio

Prompt Studio 是一个交互式设计参考库。你可以在五件网页作品里试用不同的设计，再对照提示词，用自己的话描述喜欢的细节。

![MUSE 漫游：展厅里单独陈列一幅画，两侧的箭头用来切换作品](docs/screenshots/muse.webp)

**MUSE · 三幅成展**　从九幅馆藏里挑三幅，排好顺序，给展览取个名字，点「开幕」。

在「漫游」里放大梵高的《有柏树的麦田》，细看麦浪。切到「画墙」，把它和葛饰北斋的《神奈川冲浪里》并排看。也可以试试「二选一」，每轮只留一幅。

点「看提示词」，就能把不同选法里喜欢的部分写在一起。比如：「让我自己挑两幅画，放在一起比较。不要一选完就自动换组，等我看够再走。」

## 另外四件作品

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/vela.webp" width="100%" alt="VELA GT 概念车成品页，顶部菜单叠在车身大图上"><br>
      <strong>VELA GT · 纯电概念车</strong><br>
      同一张车图，菜单直接叠在上面，还是衬一层磨砂玻璃？在工作台并排比较。
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/atlas.webp" width="100%" alt="ATLAS 经营看板，销售趋势和渠道构成图下方是订单明细"><br>
      <strong>ATLAS · 电商看板</strong><br>
      查看示例店铺 6 月 30 日的天猫订单。趋势图上是 18 笔，明细里却有 19 笔。差的那一笔是退款。
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/forma.webp" width="100%" alt="FORMA AUDIO 耳机商品页的爆炸图，标注对应标题、产品图和按钮等元素"><br>
      <strong>FORMA AUDIO · 无线耳机</strong><br>
      点爆炸图里的主标题，读它对应的提示词。到工作台调大字号，看看标题在手机上怎么换行。
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/poste.webp" width="100%" alt="POSTE 海边邮局，桌上的信封贴着不同画作的邮票"><br>
      <strong>POSTE · 海边邮局</strong><br>
      拆开贴着浪花邮票的镰仓来信。把光线换成「入夜」，读信换成「逐段」，在灯下慢慢读。
    </td>
  </tr>
</table>

在「参考库」搜「上面那排」，就能找到 VELA 的顶部导航栏。ATLAS 和 FORMA 的参考还可以单独调样式，复制配色或提示词，导出 PNG、Markdown 和 JSON。

## 本地快速开始

需要 Node.js、npm 和现代浏览器。推荐使用 Node.js 22，与 CI 一致。在仓库根目录运行：

```bash
npm ci
npm run dev
```

打开 Vite 输出的地址，从「项目档案」选作品。把地址末尾的 `#projects` 换成 `#muse/walk`，可以直接进入上图的展厅。

页面在浏览器里运行，不需要账号、后端或 API 密钥。示例效果已预先做好，运行时不调用模型，改写提示词也不会改变画面。

验证：`npm test` 运行测试，`npm run build` 先检查 TypeScript 类型，再构建到 `dist/`。各作品入口、参考导出、本地保存和源码索引见[使用与开发指南](docs/guide.md)。

## 许可与署名

项目代码采用 [MIT 许可证](LICENSE)（© 2026 ruitao Yang）。[第三方代码、字体和图标](public/THIRD-PARTY-NOTICES.txt)及以下图像按各自许可使用。

- MUSE 的画作和 POSTE 的邮票图案来自纽约大都会艺术博物馆开放馆藏（CC0 1.0）。[作品、作者与馆藏链接](public/muse/CREDITS.txt)
- VELA GT 车图使用 *Car Concept* 模型重新布光、取景和渲染。模型与纹理：Eric Chadwick，© 2024 Darmstadt Graphics Group GmbH（CC BY 4.0）。[来源、改动与署名说明](public/vela/CREDITS.txt)
