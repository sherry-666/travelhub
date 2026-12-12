# China Travel App 产品方案

Dec 11, 2026 · @Jing

## 一句话概述

做一个面向外国游客的中国旅行规划 app（English / Español / Français）：按省、市、景点浏览，每个地方能看到不同 YouTuber 的旅行视频，并在地图上画出每个视频的实际路线和每位 YouTuber 去过的所有地方。

核心建议：先做 Web（Next.js，SEO 友好），用自己整理的景点库 + 人工审核的视频路线，地图用 MapLibre + OSM 数据（WGS-84）。YouTube 只用官方 API 拿元数据、用官方嵌入播放器放视频。

| 模块 | 用户看到什么 | MVP 是否包含 |
| --- | --- | --- |
| 目的地指南 | 省 → 城市 → 景点介绍、地图位置 | 是 |
| 城市视频墙 | 某城市/景点相关的 YouTuber 视频列表 | 是 |
| 视频路线图 | 一个视频的站点顺序、地图连线、点站点跳到视频对应时间 | 是 |
| 创作者足迹图 | 一位 YouTuber 在中国去过的所有地方 | 是 |
| 行程收藏/导出 | 把视频里的站点加入自己的行程 | 第二阶段 |

## 竞品与市场空白

现有产品要么是订票加文字攻略，要么是全球通用的“视频上地图”，没有一个专门把中国目的地和 YouTuber 的真实路线结合起来、并且有西语和法语版本的产品。

| 产品 | 做什么 | 和本产品的差距 |
| --- | --- | --- |
| [Trip.com 中国攻略](https://www.trip.com/blog/china-apps-guide) | 订酒店、火车票、门票，附带文字攻略 | 以交易为主，没有创作者视频和路线 |
| 小红书 | 真实游客的图文、短视频和行程 | 中文为主，外国游客很难用；不是长视频路线 |
| 高德 / 百度地图 | 在中国境内导航 | 工具型，不做目的地发现；坐标是 GCJ-02 / BD-09 |
| [TubeTrotter](https://www.producthunt.com/posts/tubetrotter) | 在全球地图上按位置浏览 YouTube 旅行视频，可切换创作者（2024 年的个人项目） | 全球泛化、按视频打一个点，不画视频内的多站路线，也没有中国目的地内容 |
| TravelChinaGuide、China Highlights 等 | 英文文字攻略 + 卖跟团游 | 没有视频聚合，没有西语、法语 |

空白点：外国人规划中国行时，大量信息来自 YouTube 长视频，但视频里“去了哪、按什么顺序、在第几分钟”无法检索。本产品把这些变成可搜索、可在地图上看的结构化路线，再配上三种语言的目的地介绍。

需要注意的一点：YouTube 和 Google 服务在中国大陆无法直接访问，所以这个产品的主场景是出发前的规划，到了中国以后的导航仍要靠高德等本地工具。

## YouTube 视频数据

官方 YouTube Data API v3 足够支撑 MVP，但有三条硬规则决定了架构：元数据最多存 30 天就要刷新、不能自己算派生指标、不能用 API 以外的方式抓取视频内容（包括字幕）。

### 配额（[配额表](https://developers.google.com/youtube/v3/determine_quota_cost)）

| 接口 | 用途 | 成本 |
| --- | --- | --- |
| search.list | 按关键词找视频 | 单独额度：每天 100 次，每次 1 单位 |
| videos.list | 拿标题、描述（含章节时间戳）、时长、缩略图、统计 | 1 单位，一次最多 50 个 ID |
| channels.list | 拿频道信息和上传列表 ID | 1 单位 |
| playlistItems.list | 翻某个频道的全部上传视频 | 1 单位/页（50 条） |
| captions.list | 列出字幕轨 | 50 单位 |
| captions.download | 下载字幕 | 需要该视频的字幕编辑权限，第三方视频用不了 |

默认每天 10,000 单位（除 search 外共享），太平洋时间午夜重置。MVP 量级（几百到几千个视频）完全够用；以后要扩容需要通过 API Compliance Audit 申请。

### 服务条款要点（[Developer Policies](https://developers.google.com/youtube/terms/developer-policies)）

- **缓存**：非授权数据最多存 30 天，之后要删除或刷新（III.E.4.d）。做法：数据库存 video\_id，每天定时任务用 videos.list 批量刷新 30 天内到期的记录；视频被删或设为私密就下架。
- **派生指标**：不能用 API 数据算新指标（III.E.4.h）。所以不要做“热度分”之类用播放量算出来的排序，改用编辑推荐、发布时间或 YouTube 原始数字。
- **播放器**：用官方嵌入播放器，不能改、不能遮挡、不能去掉链接、不能付费墙或要求先订阅才能看（III.I、III.F.3）。点路线站点跳到对应时间点可以用 IFrame Player API 的 seekTo。
- **抓取**：必须通过 YouTube API Services 获取数据（III.I.14），所以不要用 youtube-transcript-api、yt-dlp 这类工具抓字幕或视频。
- **广告**：放了 API 数据的页面可以有广告，但页面上必须有足够的非 YouTube 内容（III.G.1.d）。你的目的地介绍正好满足这一点。
- **混排**：不能把非 YouTube 内容混进来冒充 YouTube 搜索结果，YouTube 的内容要单独标明来源（III.C.5、III.F.2）。

### 怎样按城市找视频

1. **先建创作者名单，而不是全网搜索**：手工挑 20–40 个专做中国旅行的频道（英、西、法各一批），用 channels.list 拿到上传列表，再用 playlistItems.list 翻完所有视频，几乎不花 search 额度。
2. **用 search 补漏**：每个城市跑几组关键词（如 “Chengdu travel vlog”、“qué ver en Chengdu”、“Chengdu vlog voyage”），配合 relevanceLanguage、publishedAfter、videoDuration=long 过滤。每天 100 次足够覆盖几十个城市。
3. **城市归属**：从标题和描述里识别城市名（LLM 或词表匹配），一个视频可以属于多个城市。
4. **人工确认**：后台列出候选视频，你点“收录/忽略”。

## 从视频提取路线

推荐“文字优先 + 自有景点库匹配 + 人工审核”的流水线：先用描述和章节文字让 LLM 抽地名，匹配到自己的景点库拿坐标，再在后台人工确认顺序和时间点。视频画面理解只作为补充。

### 各种信息来源对比

| 来源 | 能拿到什么 | 准确率 | 成本 | 风险 |
| --- | --- | --- | --- | --- |
| 描述 + 章节时间戳（videos.list） | 地名和对应的 MM:SS，顺序天然正确 | 有章节的视频很高；很多视频没有章节 | 几乎为零（1 单位 + 少量 LLM 文字 token） | 无 |
| 字幕 / 自动字幕 | 口述的地名和大致时间 | 中等，中文地名的英文转写常出错 | captions.download 需要视频的字幕编辑权限 | 第三方视频拿不到；用抓取工具违反 III.I.14 |
| [Gemini 视频理解](https://ai.google.dev/gemini-api/docs/video-understanding)（直接传公开 YouTube 链接） | 画面 + 语音里出现的地点，带 MM:SS | 中到高，招牌、地标能识别 | 低分辨率约每秒 100 token，一个 20 分钟视频约 12 万 token；功能仍是 preview，免费档每天最多 8 小时视频 | 商用条款尚不明确（开发者论坛上有人问过，暂无官方答复） |
| 创作者自己提交 / 授权 | 最准确的路线 | 最高 | 运营成本 | 需要建立合作关系 |
| 纯人工标注 | 你自己看视频标点 | 高 | 每个视频 10–20 分钟 | 难以规模化 |

### 推荐流水线

1. 拉取描述和章节，LLM（Claude / GPT 均可）输出结构化 JSON：`[{name_en, name_zh?, city, type, timestamp?, confidence}]`。
2. 先和自己的景点库（来自 Wikidata + OSM，带别名和中英文名）做模糊匹配，匹配上就直接用库里的 WGS-84 坐标。
3. 匹配不上的再走地理编码兜底（自建 Nominatim 或 Mapbox permanent geocoding），并标记为“待审核”。
4. 描述里信息太少的视频，可选用 Gemini 视频理解补时间点，但先确认商用条款再上线。
5. 后台审核页：左边嵌入视频，右边是站点列表和地图，拖动排序、修正时间点、点“发布”。
6. 第二阶段开放“创作者认领”：YouTuber 用 Google 登录验证频道归属后，可以自己修正路线，这也是拉创作者帮你推广的钩子。

### 准确率与成本的取舍

- 不需要每个视频都精确到时间点：MVP 里“这个视频去了哪 5 个景点、按什么顺序”就已经有价值，时间点有就显示，没有就不显示。
- 匹配自有景点库比直接让 LLM 输出坐标可靠得多：LLM 编出来的坐标经常偏几公里，而库里的坐标是确定的。
- 预计 MVP 阶段 150 个视频，人工审核每个 3–5 分钟，总共约 10 小时，这是可以接受的启动成本。

## 地图与坐标

推荐 MapLibre GL JS + OpenStreetMap 矢量瓦片，全库统一存 WGS-84 坐标。Google Maps 的中国大陆路网是 GCJ-02，而且条款不允许缓存坐标超过 30 天、不允许和非 Google 地图混用，不适合做路线库。

### 坐标偏移问题

- 中国大陆官方许可的地图（高德、腾讯、Google 的大陆路网）使用 GCJ-02，百度在此基础上再加一层 BD-09。把 WGS-84 的点画在 GCJ-02 底图上会偏 100–700 米（[维基百科](https://en.wikipedia.org/wiki/Restrictions_on_geographic_data_in_China)）。
- OSM 数据是 GPS 采集的 WGS-84，和 OSM 底图天然对齐（[OSM Wiki: China](https://wiki.openstreetmap.org/wiki/China)）。
- 规则：数据库只存 WGS-84。如果某个坐标来自高德/百度/Google 大陆路网，入库前用开源的 GCJ-02→WGS-84 转换函数转一次，并记录 `coord_source`。
- 香港、澳门不受 GCJ-02 限制，边界附近混合数据时要注意。
- Google 卫星图本身是 WGS-84，所以如果以后加卫星图层，不要和 GCJ-02 路网叠在一起切换。

### 地图服务对比

| 选项 | 优点 | 缺点 | 结论 |
| --- | --- | --- | --- |
| MapLibre + OSM 瓦片（MapTiler / Stadia，或自托管 Protomaps PMTiles） | 开源、坐标对齐、可选显示 en/es/fr 地名（OSM 的 name:en 等标签）、成本最低 | 小城镇和新景区的数据不如高德细 | **首选** |
| Mapbox | 样式好看、有 permanent geocoding 可合法存坐标 | 按量计费，比自托管贵；底层同样是 OSM | 备选 |
| Google Maps | 外国用户最熟悉 | 大陆路网 GCJ-02；Geocoding / Places 结果只能缓存 30 天且不能配非 Google 地图 | 不推荐做主地图 |
| 高德 / 百度 | 中国数据最全 | GCJ-02 / BD-09；外语支持弱；需要中国开发者账号 | 不适合目标用户 |

地理编码同样优先用开放数据：景点坐标取自 Wikidata（CC0）和 OSM（ODbL，需署名），兜底用自建 Nominatim。Mapbox 只有在请求里带 `permanent=true` 时才允许存储结果（[说明](https://docs.mapbox.com/help/dive-deeper/understand-temporary-vs-permanent-geocoding/)）。

还有一点需要实测：用户如果在中国境内打开 app，海外瓦片 CDN 和 YouTube 都可能打不开或很慢。MVP 按“出发前规划”设计即可，境内体验留到后面再优化（例如离线保存行程）。

## 目的地内容与多语言

建议用开放数据搭骨架、LLM 起草、你亲自审校的方式写目的地内容，英文作为主语言，西语和法语由英文翻译后再抽查。直接搬运其他网站的攻略文字有版权风险，也不利于 SEO。

### 内容来源

| 内容 | 来源 | 许可 | 用法 |
| --- | --- | --- | --- |
| 省、市、景点清单与坐标 | Wikidata | CC0，可自由使用 | 骨架：ID、坐标、多语言名称、维基链接 |
| 地图要素、POI 细节 | OpenStreetMap | ODbL，需要署名 | 补坐标、开放时间等 |
| 攻略类文字 | Wikivoyage | CC BY-SA（需署名并以同样许可共享改编内容） | 只作参考；直接改编会让你的文字也要用 CC BY-SA |
| 图片 | Wikimedia Commons，或自己 / 合作者拍的照片 | 各图许可不同 | 逐张记录作者和许可 |
| 原创介绍 | LLM 起草 + 人工审校 | 自有 | 每个景点 150–300 字：看点、建议停留时长、怎么去、适合季节 |

### 多语言方案

- **URL 结构**：`/en/...`、`/es/...`、`/fr/...`，每种语言一套独立页面，加 hreflang，利于各语言搜索引擎收录。
- **数据结构**：可翻译字段放到 `*_translations` 表（entity\_id, locale, field, text, status），status 区分 machine / reviewed，前端可显示“机器翻译”提示。
- **翻译流程**：英文定稿 → LLM 翻成 es、fr → 你或母语志愿者抽查热门页面。地名统一用 Wikidata 的各语言标签，避免同一景点三种译名。
- **UI 文案**：用 next-intl 之类的 i18n 库管理。
- **视频**：按视频本身的语言打标签（YouTube 返回的 defaultAudioLanguage），西语用户优先看西语创作者，同时可以切换看全部。

## 技术栈、数据模型与 MVP

建议先做一个 Next.js 网站（兼做 PWA），覆盖 5 个城市、约 20 位创作者、约 150 个审核过的视频路线。旅行规划的流量主要来自搜索，网站比原生 app 更容易被找到；原生 app 等验证了需求再用 Expo 做。

### 技术栈

| 层 | 选择 | 理由 |
| --- | --- | --- |
| 前端 | Next.js（App Router）+ React + Tailwind + next-intl | SSR/SSG 利于 SEO，多语言路由现成 |
| 地图 | MapLibre GL JS（react-map-gl）+ MapTiler 或 Protomaps 瓦片 | 见上一节 |
| 数据库 | Postgres + PostGIS（Supabase 或 Neon） | 地理查询、路线线串 |
| 采集与处理 | Python 定时任务（google-api-python-client + LLM SDK） | 你熟悉 Python，脚本式流水线最省事 |
| 后台 | Next.js 内的 /admin 页面 | 审核视频和路线 |
| 部署 | Vercel + 托管 Postgres，定时任务用 GitHub Actions cron 或 Cloud Run job | 都在中国境外，不需要 ICP 备案 |

### 数据模型草图

| 表 | 主要字段 | 说明 |
| --- | --- | --- |
| province | id, wikidata\_id, slug, geom | 省级行政区 |
| city | id, province\_id, wikidata\_id, slug, location(point) | 城市 |
| poi | id, city\_id, wikidata\_id, osm\_id, type, location(point, WGS-84), coord\_source | 景点、街区、餐厅、车站 |
| poi\_alias | poi\_id, alias, lang | 用于匹配 LLM 抽出的地名 |
| creator | id, youtube\_channel\_id, language, last\_refreshed\_at | 只存 ID，标题头像等 30 天内刷新 |
| video | id, youtube\_video\_id, creator\_id, language, published\_at, last\_refreshed\_at, status | 同上 |
| video\_stop | video\_id, poi\_id, seq, start\_sec?, confidence, source(chapters/llm/gemini/manual/creator), review\_status | 路线的核心：一个视频的有序站点 |
| video\_city | video\_id, city\_id | 一个视频可属多个城市 |
| translation | entity\_type, entity\_id, locale, field, text, status | en/es/fr 文字 |

视频路线 = 按 seq 取该视频的 video\_stop 连线；创作者足迹图 = 该创作者所有视频的 video\_stop 去重后的 poi 集合。

### MVP 范围

- **城市**：北京、上海、西安、成都、重庆。这是我根据外国游客常见路线的推测，建议先用 search.list 统计各城市视频数量再定。
- **内容**：每城 15–20 个景点介绍；约 20 位创作者（英 12、西 4、法 4）；约 150 个审核过路线的视频。
- **功能**：城市页、景点页、视频路线页（嵌入播放器 + 地图连线 + 点站点跳时间）、创作者足迹页、三种语言切换。
- **不做**：用户账号、订票、评论、原生 app。

### 开发顺序

1. 用 Wikidata 导入 5 个城市的景点库和别名，建好 Postgres/PostGIS 表。
2. 写 YouTube 采集脚本：创作者名单 → 上传列表 → videos.list，加上 30 天刷新任务。
3. 写 LLM 抽地名 + 景点库匹配，生成待审核的 video\_stop。
4. 做 /admin 审核页，把前 30 个视频审完，边审边调 prompt。
5. 做视频路线页和创作者足迹页（英文）。
6. 做城市页和景点页，LLM 起草英文介绍。
7. 加 es/fr 翻译和 hreflang，上线。
8. 审完剩余视频，在 Reddit 的中国旅行版块等地方收集反馈。

## 待定问题

- [ ] 先做网站还是直接做手机 app？本方案建议先做网站。
- [ ] 赚钱方式：酒店/火车票联盟分佣、广告，还是付费行程功能？注意不能对看 YouTube 视频收费。
- [ ] 第一版是否三种语言同时上线，还是先英文、再加 es/fr？
- [ ] MVP 的 5 个城市按本方案定，还是你有自己想先做的地方？
- [ ] 是否愿意主动联系 YouTuber 合作（让他们认领和修正路线），还是先完全靠自动提取 + 自己审核？
- [ ] 是否用 Gemini 直接看视频补时间点？这一功能仍是 preview，商用条款尚不明确。
- [ ] 每月愿意花在地图瓦片、LLM 和托管上的预算大概是多少？
- [ ] 以后是否要收录 Bilibili、小红书等中文平台的视频？它们没有对外开放的同类 API。

## 来源

- [YouTube API Services – Developer Policies](https://developers.google.com/youtube/terms/developer-policies)
- [YouTube Data API 配额表](https://developers.google.com/youtube/v3/determine_quota_cost)
- [Captions: download](https://developers.google.com/youtube/v3/docs/captions/download)
- [Gemini API – Video understanding](https://ai.google.dev/gemini-api/docs/video-understanding)
- [Gemini 开发者论坛：YouTube 链接商用条款问题](https://discuss.ai.google.dev/t/terms-for-passing-public-youtube-urls-to-gemini-api-in-a-commercial-app-which-document-governs-this/189597)
- [Google Maps Platform Service Specific Terms](https://cloud.google.com/maps-platform/terms/maps-service-terms/.)
- [Mapbox: Temporary vs Permanent Geocoding](https://docs.mapbox.com/help/dive-deeper/understand-temporary-vs-permanent-geocoding/)
- [Wikipedia: Restrictions on geographic data in China](https://en.wikipedia.org/wiki/Restrictions_on_geographic_data_in_China)
- [OpenStreetMap Wiki: China](https://wiki.openstreetmap.org/wiki/China)
- [The Chinese Offset（Babel Street）](https://www.babelstreet.com/blog/navigating-geographic-challenges-in-maps-chinese-offset)
- [TubeTrotter（Product Hunt）](https://www.producthunt.com/posts/tubetrotter)
- [Trip.com China apps guide](https://www.trip.com/blog/china-apps-guide)
