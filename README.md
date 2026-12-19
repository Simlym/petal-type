# 花瓣打字 · Petal Type

**面向键盘初学儿童的离线中文打字练习软件。**

从 F、J 两个定位键开始，逐步练习字母、英语单词和中文拼音，再通过音乐、游戏与校园任务巩固。无需账号，不依赖网络或后台服务。

当前版本：**1.1.0**　适用平台：**64 位 Windows 10 / 11**

![打字闯关中的指法与键盘提示](docs/screenshots/typing.png)

## 主要功能

| 模块 | 内容 |
| --- | --- |
| 打字闯关 | 16 关覆盖 26 个字母、分号和空格；小手图示与键盘同步提示，最后两关练习短词和拼音字母。 |
| 词语练习 | 覆盖小学一年级至五年级上下册，包含英语 850 条、语文拼音 576 条；支持分册、分组、默写、提示和错词复习。 |
| 音乐小屋 | 12 首小曲、4 种合成音色和记忆模式；另有 3 张自定义乐谱，可保存旋律与输入间隔。 |
| 游戏乐园 | 5 款键盘游戏，每款 3 档难度，共 15 枚奖章；支持字母、英语单词和中文拼音挑战。 |
| 快乐校园 | 班级姓名拼音、校园词语、对话、故事、运动和错音复习，并保存班级与家长报告。 |
| 换装小屋 | 经典头像、自由捏脸、服装配色与配饰搭配，支持自动头像和全班头像去重。 |
| 花园奖励 | 完成关卡和乐曲可收集 28 朵花；浇水练习优先生成之前按错的键。 |

## 快速开始

### Windows 客户端

1. 双击 `PetalType.exe` 即可运行，无需安装。
2. 电脑需要 Microsoft Edge WebView2 运行时；缺失或版本过低时，程序会提示安装或更新，不会自行下载。
3. 使用实体键盘并切换到英文输入法，不用按 Shift。

详细运行环境、数据位置和验收方法见 [构建及 Windows 验收](BUILD.md)。

### 浏览器预览

直接打开 `web/index.html` 可以预览界面和练习内容。浏览器存档与 Windows 客户端相互独立。

### 输入约定

- 字母不区分大小写。
- 中文拼音无需输入声调或空格，`ü` 使用 `v`。例如“旅行”显示为 lǚ xíng，实际输入 `lvxing`。
- 校园输入区按音节显示提示，例如“林可欣”显示为 lin · ke · xin，实际连续输入 `linkexin`。
- 默写模式不会提前展示尚未输入的字母；手动校音时建议用空格分隔音节。

## 校园与班级

### 我的班级

![我的班级 · 分发作业](docs/screenshots/classroom.png)

从「快乐校园 → 我的班级」进入教室：

- 直接输入姓名拼音自由点名，或点选人物进行跟打、默写和临时提示。
- 课堂点名按名单顺序练习；分发作业会随机抽取同学，每人一本。
- 拼对姓名后点亮合影人物，也可以点击未点亮的人物单独练习。
- 「管理名单」支持逐个添加，或从 Excel 粘贴姓名、性别、身份和可选拼音；保存前可以校音。
- 使用本地 pinyin-pro 3.29.5 生成读音，班级档案支持 JSON 备份与恢复。

### 校园生活

| 校园地图 | 校园活动 |
| :---: | :---: |
| ![校园地图](docs/screenshots/campus.png) | ![校园生活](docs/screenshots/life.png) |

点地图上的建筑或路牌就能进入活动。同色路牌属于同一场景，进入后可以用顶部标签切换。比如点跑道参加运动会，点滑梯找朋友，在操场内也能直接切换这两个游戏。

| 场景 | 可以切换的活动 |
| --- | --- |
| 教学楼 · 我的班级 | 自由点名、课堂点名、分发作业、班级合影、调座位 |
| 图书馆 | 校园词语、校园故事、错音复习 |
| 操场 | 操场找朋友、校园运动会 |
| 生活街 | 校园小店、快乐食堂 |
| 兴趣社团 | 校园小侦探、校园游园会 |
| 伙伴广场 | 早安打招呼、日常对话、校园小信使 |
| 温馨小屋 | 换装小屋、我的小屋、校园萌宠 |

点地图下方的「校园的一天」可以按五个时段挑选练习。原来的「校园生活」列表也可继续使用。各入口共用进度，切换活动会结束当前一轮，已获得的奖励保留。

| 校园的一天 | 校园小店 |
| :---: | :---: |
| ![一天的五站行程](docs/screenshots/school-day.png) | ![拼写同学需要的商品](docs/screenshots/shop.png) |
| 校园萌宠 | 我的小屋 |
| ![陪伴小兔](docs/screenshots/companion.png) | ![用校园币布置小屋](docs/screenshots/cottage.png) |

- 校园小店接单、快乐食堂配餐，拼写赚校园币，在收藏册兑换贴纸。
- 校园萌宠，照顾小猫、小狗和小兔，收集亲密度。
- 校园小侦探，根据线索作选择，再打出答案的拼音。
- 校园游园会，放气球、捞鱼、猜灯谜，集齐三枚章。
- 我的小屋，布置家具，换四季天气，练习 20 个季节词语。
- 每站完成一轮即可点亮，第二天重新出发。校园币、家具和萌宠亲密度会保留。
- 四棒往返接力与校园小信使。
- 40 个校园词语、16 组短对话和三章故事。
- 根据实际错误安排的错音复习，并在合适时补充同音节练习。
- 最近七个本地日历日的按键数、准确率、完成练习项和接力完赛数报告。

每日任务按实际可参与人数设置上限，每项每天最多获得一颗星。累计星星可解锁教室装饰，星星不会消耗。

| 四棒接力 | 校园故事 |
| :---: | :---: |
| ![四棒接力](docs/screenshots/relay.png) | ![校园故事](docs/screenshots/story.png) |

### 换装小屋

| 自由捏脸 | 服装搭配 |
| :---: | :---: |
| ![捏脸](docs/screenshots/custom-face.png) | ![穿搭](docs/screenshots/dressup.png) |

- 保留 32 款经典头像，也可以组合发型、发色、脸型、眼睛、嘴型、眼镜和脸颊。
- 提供 12 款上衣、10 种配色，裤裙、鞋款和鞋色可独立选择，并支持发饰、领饰和挎包。
- 自动分配头像时会避免重复；手选头像后，可通过「全班去重」确认更换重复形象。
- 去重只比较头像配置，不比较衣服和配饰；随机搭配会保留头像。
- 人物在换装、教室和操场共用同一套分层 SVG 形象。

## 练习与激励规则

- **词语练习**：默认三年级上册，每轮 5 词，可跨册复习、按组续练，并将当前选词范围带入限时挑战。
- **音乐练习**：示范带节奏，演奏只判断音序；小小作曲家支持回放、撤销和恢复最近清空的乐谱。
- **限时挑战**：海风赛车和花园保卫战提供 3 秒预备、3 档难度和 90% 准确率要求；Esc 可暂停，切出窗口会自动暂停。
- **挑战速度**：三档目标从每分钟 30、60、90 个正确键起步，每次可增加 6 键，最高 180 键。
- **原创配乐**：可跟随场景播放，也可单独选择 7 段循环背景音乐；音乐小屋的琴声独立控制。

## 存档、重置与隐私

- 练习不依赖账户、网络或后台服务，进度保存在本机。
- Windows 客户端数据位于当前用户的 `%LOCALAPPDATA%\PetalType\WebView2`。
- 主存档使用 `petalType.v4`，首次启动可依次读取 `petalType.v3`、`petalType.v2`，早期存档保持独立。
- 班级档案和合影进度单独保存在 `petalType.classroom.v1`，校园币、收藏、活动进度、校园统计和复习记录随班级备份保存。
- 设置中的「重置进度」可仅重置校园，或重置全部学习进度；操作前需要二次确认。
- 两种重置方式都会保留班级名单、座位、人物搭配、自创乐曲和偏好设置。

## 上海小学选词范围

选词参考上海市教委 2026 年春季和秋季用书目录，并结合公开复习资料和主题补充编写。不同学校的教材版本可能不同，目录也不提供逐课词表，因此无法保证与学校课本逐词一致。

详细说明见 [英语选词说明](英语选词说明.md) 和 [语文选词说明](语文选词说明.md)。家长的使用说明见 [家长指南](家长指南.txt)。

## 开发与构建

### 技术结构

应用使用 Go、Wails v2 和 WebView2，所有界面资源嵌入 Windows x64 单文件程序。

| 路径 | 用途 |
| --- | --- |
| `main_windows.go` | Windows 客户端入口。 |
| `build/main.go` | 构建、资源嵌入与可执行文件校验。 |
| `web/app.js`、`web/lessons.js` | 主界面、课程设置与基础练习。 |
| `web/vocab.js`、`web/school.js` | 词语练习与选词筛选。 |
| `web/audio.js`、`web/studio.js` | 配乐、琴声与乐曲创作。 |
| `web/arcade.js`、`web/rush.js` | 经典游戏与限时挑战。 |
| `web/classroom.js`、`web/campus.js`、`web/life.js` | 班级、校园地图与校园生活。 |
| `web/outings.js`、`web/cottage.js` | 小店、食堂、萌宠、侦探、游园会、小屋和天气。 |
| `web/faces.js`、`web/characters.js` | 分层头像、头像去重与人物形象。 |
| `web/art/` | 本地图像和 SVG 场景资源。 |
| `tests/` | 基于 Node.js 和 Playwright 的自动测试。 |

### 从源码构建

安装 Go 1.26 或更高版本，在项目根目录执行：

```sh
go run ./build
```

构建结果：

- `dist/PetalType.exe`：免安装的 Windows x64 图形程序。
- `dist/THIRD-PARTY-NOTICES.txt`：随程序分发的第三方许可文本。

首次构建需要联网下载 Go 依赖。无需 Wails CLI、Node.js 或 C 编译器；修改页面或图像后需要重新构建。

## 自动测试

准备 Node.js、Playwright 和 Chromium：

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
```

也可以通过 `CHROMIUM_PATH` 环境变量指定本机 Chromium。

按需要运行测试：

```sh
# 基础练习、花园、创作与存档
node tests/smoke.cjs
node tests/play.cjs
node tests/pet.cjs

# 词语、游戏与限时挑战
node tests/words.cjs
node tests/rush.cjs

# 校园、班级与校园生活
node tests/campus.cjs
node tests/map.cjs
node tests/classroom.cjs
node tests/life.cjs
node tests/outings.cjs

# 拼音分节、进度重置、捏脸与换装
node tests/progress.cjs
node tests/wardrobe.cjs
```

重新生成基础界面截图：

```sh
node tests/capture-readme.cjs
```

当前测试版未签名。Windows 真机启动、DPI 缩放和扬声器效果仍需按 [BUILD.md](BUILD.md) 进行实测。

## 设计参考与素材

| 参考项目 | 借鉴方向 |
| --- | --- |
| [KTouch 指法教学](https://github.com/KDE/ktouch/blob/master/doc/index.docbook#L282-L292) 与 [准确率说明](https://github.com/KDE/ktouch/blob/master/doc/index.docbook#L639-L654) | 定位键、手指分工、归位和准确性优先。 |
| [Tux Typing](https://github.com/tux4kids/tuxtype/blob/master/README#L26-L51) | 用可见的角色反馈和奖励增加练习动力。 |
| [GCompris 键盘活动](https://github.com/KDE/gcompris/blob/master/src/activities/keyboard_training/ActivityInfo.qml#L16-L23) 与 [节奏活动](https://github.com/KDE/gcompris/blob/master/src/activities/play_rhythm/ActivityInfo.qml#L28-L37) | 单键目标、示范、调速和逐步收起提示。 |

以上项目仅作为产品设计参考，没有复制其程序、角色或音乐。三首经典曲使用公版旋律的简短改编；人物与部分背景由图像生成工具创作，其余角色、花朵和按键图形使用 SVG 或 CSS 绘制，声音由 Web Audio 合成。
