# 手话 · 产品提案网页

以用户指定的《手语教学产品提案汇报 (1).docx》及其后续提供的迭代规划文案为内容依据，首页采用照片墙与光球背景，前景红黑双手已移除。首页保留原照片墙与光球；后续内容使用用户提供的蓝白纹理背景（高斯模糊 5px、不透明度 25%），搭配黑灰文字与大块留白。

## 页面顺序

1. 首页用 8 张真人手语摄影组成 React Bits DriftWall 浅色漂移背景，中文标题和英文小字位于浅色 Orb 中心，光球与文字整体在首屏水平、垂直居中，桌面与手机保持一致。顶部“首页”导航、红黑双手和原 CTA 已移除；左上方加入“手语 · Hand Talking · ”CircularText 环形文字。
2. 产品定义位于首页与市场调研之间：完整原段落一次显示在左侧照片中居中的毛玻璃卡片内，底板不透明度为 30%，文字保持普惠体 Bold 白色。右侧黑框现已放入三段产品演示视频，移除缩略图窗口，仅保留底部左右箭头、01 / 03 页码与同步进度条。手机端文案在上、视频在下。
3. 市场调研：四个原文标题使用 React Bits FlowingMenu，悬停时保持流动字带，点击后以弹窗卡片展示该标题对应的完整灰色正文。下方三组数据采用等距透视立体柱图，可切换供需、采购与市场结构；“查看文档原图”入口及其展开区域已移除，保留数值和来源说明。
4. 竞品分析：五款产品的官方 Logo、React Bits FlexCarousel 与联动 BorderGlow 卡片。拖拽轮播或使用方向键切换，卡片上方通栏显示该产品的“定位概括”（五款产品的“产品使用体验总结”标题及内容已删除），下方在同一白色外框内显示对应的原文详情与截图；原独立详情板块及其标签已合并。华夏手语通、国家通用手语词典分别匹配各自原文，词典的三张截图仅归入词典；九张原截图按原数量接入 React Bits BounceCards（词典三张，Lingvano、ASL Bloom、Signs 各两张，华夏手语通无截图），切换时弹出、悬停或聚焦时展开，点击或按 Enter/空格放大；横竖截图完整显示，手机端自适应宽度，减少动态效果时直接显示。切换时详情用 AnimatedContent 淡入上移；手机端上下排列，纵向滚轮仍用于页面滚动。
5. 产品展示：位于竞品分析之后、后续迭代规划之前，采用白板手绘风。蓝色原创 SVG 人物逐笔绘出，完成后轻微摇摆；手写感中英标题与深色笔刷形状入口链接到用户提供的 https://sign-practice-demo-20261203.tiledcashew128.chatgpt.site ，新窗口打开。入口与流程文字始终可读，手机保留中间三个人物，减少动态效果或无 JavaScript 时显示完整静态插画。此前的三段视频仍位于产品定义右侧黑框。依上传顺序为医院窗口、家庭沟通、手语学习，保留原声音与画面、手动播放及原生进度/音量/全屏控制；切换、离屏或页面隐藏时暂停。视频与封面仍内嵌单文件 HTML，原件保存于 assets/product-demo。
6. 后续迭代规划：蓝色螺旋丝带保留 01 在底、03 在顶的空间关系。Three.js 关节小人进入视口后自动上楼，按 01—03 依次到达；同一时钟驱动位置与当前阶段说明，抵达时淡入文字，前两层各停留 8 秒。增强模式下完整楼梯与当前阶段说明并排，三个阶段按钮从一开始即可点击；点击后立即显示对应完整内容，取消手动切换的渐隐等待，小人同步到位并暂停，内容停留在所选阶段；下方播放控制和到达提示行已删除；手机改为上下排列。离屏或标签隐藏时暂停时间推进。减少动态效果、无 WebGL2、上下文丢失时展示完整静态三阶段与原人物剪影。保留全部阶段原文；未来展望改为下方独立图文板块，标题下方引导段按用户要求不再展示。

原文末尾的演讲文字稿不在用户指定的演示页顺序中，因此未增加为新板块。提案内原有数据与评价保持原样，本次没有进行独立事实核验。

7. 未来展望：在后续迭代规划之后使用参考图的编辑式构图，左侧大字“抬手 / 即沟通”与社会价值原文，中间为带斜切角的双手手语动作特写，右侧叠放医院前台服务、芯片技术两张白色图片卡片。点击右侧任一卡片时，大图、两行大标题和说明原文同步切换为该项；原主图回到被点击的卡片位置，三项内容可反复互换；图片轻微视差，进入时渐显，触屏不接管滚动。三张 Pexels 配图已本地化并内嵌，来源与许可见 `assets/outlook/sources.json`。

8. 结尾页：在未来展望之后加入用户参考的折页展开效果。底色沿用全站蓝白纹理（模糊 5px、不透明度 25%），蓝灰细横线被鼠标牵引成折角，露出与首页气泡一致的浅紫、淡蓝、青色渐变夹层，气泡显示“谢谢观看！”。首次进入柔和展开，鼠标移动时折角与气泡缓动跟随，移出回到默认展开构图；手机与减少动态效果设置保留可读的展开画面，触屏正常纵向滚动。源码为 `src/closing-fold.jsx/css`，挂载位置 `#closing-fold`，章节锚点 `#closing`。2026-12-04 的交接存档是添加结尾页之前的快照，保持不变。

## 维护

- `assets/backgrounds/blue-grain.jpg`：用户提供的蓝白纹理原图；`assets/site-background.css` 使用独立固定层显示，模糊 5px、不透明度 25%，仅透过首页之后的内容区域。首页保留不透明白底、DriftWall 照片墙和 Orb，文字及图表不会被一起模糊。
- `src/components/BellToggle.jsx`、`BellToggle.css`：用户提供的 React Bits 按钮组件，保留许可证，补充标签语义与键盘支持。`src/market-bell-tabs.jsx` 将三组图表切换增强为单选按钮：供需天平、采购单据、市场饼图分别对应内容，使用已有 Motion / Hugeicons 依赖；按下、图标摆动与选中颜色渐变均保持白底页面风格。
- 五张图表下方的十七项数值使用打字机效果，涵盖供需人数、覆盖率、采购金额、市场估算和市场份额：进入视口或鼠标移入时逐字显示，与对应柱体升起联动；固定每个字符的位置，避免打字时版面跳动，读屏器始终读取完整数值。灰色说明维持原样。
- 数值独立重新进入视口时会重播；标签切换期间立即呈现完整数值，其余时候以每字 100ms、各数值间隔 150ms 显示；低于 20% 可见比例时恢复完整文字，减少动态效果设置下始终静态显示。
- `assets/market-charts.js`：鼠标移入图表、点击 / 点按或键盘聚焦时，数据柱从底面依次升起（1 秒、相邻柱错开 90ms），标签随柱顶移动。逐顶点插值保持透视底面不变，结束后恢复精确原始坐标；离屏、隐藏标签或系统减少动态效果时恢复完整静态图。
- `assets/market-data.json`：从三张 Word 原图转录的数值、单位、估算范围和出处；`scripts/market_charts.py` 用同一投影生成 SVG 立体柱，`assets/market-charts.css` 维护布局。供需人数保留对数刻度，“不足”按上限绘制；基准市场估算用浅色顶段表现 1.8–2.0 区间。无 JavaScript 也可显示图形与完整数据；手机上图形可横向滚动，数值列表自动换行。
- `assets/product-proposal.docx`：用户提供的 Word 原文件。
- `assets/proposal-images/`：从 Word 提取的 12 张原图，无修改。
- `assets/proposal.css`、`assets/proposal.js`：页面样式、页内图文切换、原图放大与原生视频控制；板块过渡统一交给 `src/section-transitions.js`。
- `src/components/FlexCarousel.jsx`、`FlexCarousel.css`：React Bits 官方 JavaScript + CSS 版本。移除了示例照片，Logo 不裁切，加入无 WebGL2 时的静态降级；许可证在同目录保留。
- `src/competitor-carousel.jsx`、`competitor-cards.css`：Logo 轮播、表格摘要与详情共用当前产品状态。摘要读取 Word 表格，详情按产品名与 `.competitor-detail-source` 精确匹配，全部在同一 BorderGlow 卡片内；共用网格占位以保持切换高度稳定。静态表格同步删除体验总结列；增强成功后隐藏表格与详情源；无 JavaScript 时显示全部静态内容，缺少 WebGL2 时可通过 Logo 按钮切换卡片。
- `src/components/BorderGlow.jsx`、`BorderGlow.css`：用户提供的边缘发光组件，使用白色背景，保留同目录 React Bits 许可证。
- `src/components/FlowingMenu.jsx`、`FlowingMenu.css`：React Bits 流动菜单，补充可选说明文字、离屏暂停和减少动态效果处理；依赖 Hugeicons。`src/market-flowing-menu.jsx` 从原市场四段直接读取标题与说明，增强成功后隐藏原排版作为无 JavaScript 降级。
- `src/components/AnimatedContent.jsx`：用户提供的 React Bits 入场组件，使用 GSAP / ScrollTrigger；`src/competitor-details.jsx` 读取 Word 图文并导出卡片内的详情组件。选中产品时，以 48px 位移、0.8 秒、0.08 秒间隔呈现图片和正文，减少动态效果时直接显示。图片放大通过事件委托支持动态面板。
- `src/definition-card.jsx`、`definition-card.css`：完整定义放在照片区域居中的 30% 不透明度毛玻璃卡片内，尾部句号仍按此前要求省略。右侧通过挂载时移动原视频 DOM 接入演示，保留既有事件监听与播放状态，不复制视频。`#definition-demo-source` 提供无 React 时的原生视频降级内容，增强后隐藏空源容器。
- `src/market-flowing-menu.jsx`、`market-flowing-menu.css`：四个标题共用原生 dialog，灰色说明逐项读取原文。卡片沿标题方向小幅浮出，等比展开、柔和淡入并逐渐清晰；移除硬裁切、翻转和槽口。打开用 0.9 秒缓停，关闭单独用 0.56 秒缓动缩拢淡出，快速打断时从当前状态连续收回。无关闭按钮，点击卡片外任意位置或按 Esc 关闭。打开及收回期间锁定背景滚动和焦点，结束后焦点返回触发标题；减少动态效果时直接显示/关闭，鼠标悬停的字带滚动效果保持不变。
- `src/components/ScrambledText.jsx`、`ScrambledText.css`：此前使用的 React Bits 文字组件，源码保留供回溯；`src/definition-scramble.jsx` 已从入口移除，不恢复乱码扰动效果。
- `src/components/DriftWall.jsx`、`DriftWall.css`：用户提供的 React Bits 组件，移除演示图片，增加装饰背景模式、离屏暂停与减少动态效果支持。
- `src/hero-drift-wall.jsx`、`hero-drift-wall.css`：首页背景，按屏幕宽度使用 3 / 5 / 7 列，8 张照片交错排列，12px/s 缓慢漂移，文字区域白色渐隐。
- `src/hero-transition.js`、`hero-transition-model.js`、`hero-transition.css`：在首页顶部向下滚动、向上滑动或按翻页键时触发约 5.4 秒的同步粒子转场。取消小泡泡分裂方案，直接采样原 Orb 的一帧渐变和透明轮廓，将其拆成不超过 3.2px 的彩色粒子，中文标题按字形生成深色粒子。光圈与文字共用运动、淡出曲线，从触发瞬间开始消散；背景从同一时刻全屏淡白。3.6 秒时粒子完全消失且背景完全白色，保持 0.2 秒后交接到产品定义，3.8–5.4 秒第二页渐显。只采样一次 WebGL 画面，过滤透明区域与中性白色，避免生成白雾；无 WebGL 时从同色静态柔光采样。转场临时锁定滚动，结束后恢复；标签隐藏时暂停，向上滚动可在交接前取消，Esc 可跳过。减少动态效果或缺少 Canvas 2D 时保留普通滚动。返回首页后可再次触发，不增加可见按钮。
- `src/components/Orb.jsx`、`Orb.css`：用户提供的 React Bits WebGL2 光球；`src/hero-orb.jsx`、`hero-orb.css` 将其放在首页文字后方，中心使用透明遮罩，仅保留外围浅色流动光晕，不透明度 40%、高斯模糊 2px，尺寸响应屏幕变化。离屏暂停，尊重减少动态效果设置；不支持 WebGL2 或上下文丢失时使用静态柔光。
- `src/components/CircularText.jsx`、`CircularText.css`：用户提供的 React Bits 环形文字组件，使用 Motion。`src/hero-circular-brand.jsx`、`hero-circular-brand.css` 放置首页左上方品牌文字，字重 800、颜色跟随主题蓝色 `var(--accent)`，在此前版本上等比放大 1.6 倍，桌面直径 92.8px、手机 70.4px；字体分别为 16.8px / 13.2px，内圈收紧 3.2px，字距保持相同比例，支持旋转、悬停加速与拖动；减少动态效果时停止自动旋转。
- `assets/hand-wall/`：从 Pexels 下载的真人手语照片；`sources.json` 保存摄影师、原页面、资源链接与许可链接。仅用于背景装饰，不为照片标注具体手语含义。
- `src/presentation-effects.jsx`：首页背景、市场调研与竞品区域共享 React 的挂载入口；`scripts/build-carousel.mjs` 打包为 `assets/presentation-effects.js` 与 CSS，再内嵌至页面。
- `assets/competitor-logos/sources.json`：五款 Logo 的官方商店或官网来源；Signs 保留官网 SVG 路径，放在品牌紫色底板上。
- `scripts/build-page.py`：从 Word 直接提取原文与表格，保留现有 hero，生成 `index.html`。
- `DESIGN.md`：用户确认的布局与视觉约束。

## 全页转场与弹窗强调

首屏保留光圈、文字同时粒子消散和背景闪白。后续使用 `src/section-transition-entry.js` 独立启动，不再依赖 React / WebGL 组件是否挂载成功。`section-transitions.js`、`section-transition-model.js`、`section-transitions.css` 在六处相邻板块交界触发约 1.35 秒的完整流程：当前内容退场、全屏遮罩完全合拢、在遮挡下切换阅读位置、下一板块入场。市场使用淡白交接，竞品使用左右合页，产品展示使用纸张推移，迭代规划向上推进，未来展望横向揭幕，结尾使用上下折页。向上回看也有相应衔接。

长板块内部仍是正常滚动，只有接近相邻板块边界时才临时固定页面；触摸、滚轮和翻页键均能触发。大幅直接拖动滚动条或锚点跳转不强制拉回中间板块。共享的 `src/page-scroll-lock.js` 保存并恢复原有样式，交接后恢复正常滚动；Esc 可直接结束转场，切后台暂停，窗口变化、打印及离开页面会清理。弹窗打开时及首屏粒子转场期间不接管。减少动态效果时改成约 0.55 秒的纯淡入淡出。平时不设置内容透明度，末尾保持完整可见。

`assets/market-motion.js` 把市场数据切换做成便当盒抽屉：图表以圆角浅色卡片组织，双列与单列图表通过 FLIP 坐标和尺寸过渡衔接，旧抽屉底槽向内收，新卡片向外拉出并落稳；鼠标悬停时卡片轻轻抬起。新标签和完整数值立即更新，柱体与标签用约 620ms 的上升动效就位，数值条目一起移动。不对不同单位、不同数据集的数字做中间值插值。快速重复点击会中断旧动画并以最后一次选择为准；减少动态效果直接切换。原有逐字效果保留在独立进入视口和手动重播时，切换标签期间不等待逐字显示。

构建器在 `proposal-ui` 与 React bundle 之前内嵌独立的 `section-transitions-ui`，CSS 也单独产出再内嵌；修改源文件后需重建并刷新浏览器已打开的 HTML。2026-12-04 的 DOM / 时序检查覆盖了十二个正反向边界、遮罩交接、长板块阅读、取消与恢复、首页粒子回归，以及 100 次连续数据切换和全部 17 项原数值。浏览器连接不可用，本轮未完成实际视觉验收。

市场调研弹窗中的数字（包含原单位，例如“2,780 万”“1 万人”）以及“「可培训、可考核、可采购」”用 `<strong>` 加粗并使用 `var(--accent)` 主题蓝色，正文措辞、标点和其他灰色文字保持原样；样式仅限对应弹窗。

先安装锁定依赖（`npm ci`），执行 `node scripts/build-carousel.mjs` 与 `python3 scripts/build-page.py` 重建；已有打包产物时只需后者。文字、样式、React / OGL 运行时、JavaScript 与全部图片内嵌在单个 `index.html`；除 Google Font 外无外部资源依赖。

本地预览：`python3 -m http.server 5173 --bind 127.0.0.1`，打开 http://127.0.0.1:5173/#home 。

旧版学习界面源码保留在 assets 中供回溯，当前网页不加载，不提供摄像头、学习记录或旧场景路由。未改动浏览器已有存储。

- `assets/brand-theme.css`：以当前视频按钮的蓝色和首页气泡的淡紫、浅青统一全站主题。`--accent: #486bc4` 用于板块主标题、图标、环形品牌字及选中态（白字）；`--accent-bright: #5b8cff` 用于深色播放器上的箭头和进度条。悬停、焦点、丝带正背面、竞品卡片光晕使用同组色阶；淡紫/蓝/青环境色为 `#d2b5f5 / #c8cff6 / #b8e8f2`。正文、首页主标题、数据分类、产品 Logo 与原始媒体保留原色。由页面构建器最后内嵌。

- `src/roadmap-timeline.jsx` / `.css`：完整静态时间轴与 Three.js 增强布局、即时阶段切换；`src/roadmap-climber.js`：透明正交画布上的关节人物、前后绕行遮挡与资源清理；`src/roadmap-journey.js`：路径和统一到达时钟。Three.js 0.187.0 随本地包打入单文件 HTML，无外部模型或运行时 CDN。原文读取 `assets/roadmap-content.json`，首页仍用本地普惠体 Bold。

- `assets/product-demo/sources.json` 保存三段视频顺序、原文件名与 SHA-256；`product-demo.css` 管理黑框视频与底部箭头切换栏。`scripts/build-page.py` 仅内嵌一次视频和封面，在产品定义内生成播放器；`assets/proposal.js` 负责左右箭头、键盘切换、页码/进度同步及暂停。`#demo` 锚点保留在播放器上。
- 结尾“谢谢观看！”采用 SVG 亮度遮罩挖空浅色气泡，字形透出实际下层的渐变；保留屏幕阅读器可读标题。

- `assets/product-showcase/illustration.svg`：本地原创手绘人物矢量插画；`assets/product-showcase.css/js`：白板排版、逐笔描线、轻微摆动及离屏暂停。`scripts/build-page.py` 内嵌完整板块与演示链接，锚点为 `#product-showcase`，不依赖外部 iframe 或插画请求。

- `assets/future-outlook.css/js`：独立未来展望的响应式叠层版式、入场与轻微图片视差；原文仍取自 `assets/roadmap-content.json` 的 outlook。`scripts/build-page.py` 生成静态 `#future-outlook`，JavaScript 将原生 details 增强为原生按钮，点击时互换主图与缩略卡片并同步标题、正文；无 JavaScript 时可展开静态卡片，打印时单独呈现三段全文。`assets/outlook/` 保存三张已核实来源的 Pexels 图片及来源清单。

未来展望配图按最新反馈调整：主图使用 Kevin Malik 的双手手语特写，商业生态使用 Pavel Danilyuk 的医院前台接待场景，芯片图保留。页面下方摄影署名行已删除；来源、摄影师、许可及校验和只保留在 assets/outlook/sources.json，供维护追溯。

未来展望大标题与主图重叠的字形按内容适配：商业生态的浅色医院图片上使用黑色，数据技术图片上保持白色，图片范围之外保留原黑色 / 深蓝色。裁切边界根据实际图片与文字坐标更新，随内容切换、窗口尺寸和字体加载适配；手机标题位于图片上方时维持原色。
