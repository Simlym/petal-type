# 花瓣打字 · Petal Type 0.7.1

给刚开始接触实体键盘的孩子做的中文 Windows 桌面练习程序。打开即可按键，从 F 和 J 两个定位键开始。基础课程可以按自己的节奏练习，熟练后可选限时挑战。

## 校园生活

从「快乐校园」点击「校园生活」，选择四棒往返接力、校园小信使、校园词语、日常对话、校园故事或错音复习。地图也可直接进入运动会和小信使。接力赛按正确字母推进，错键只提示，不扣距离。

![校园生活](docs/screenshots/life.png)

![四棒接力](docs/screenshots/relay.png)

40 个校园词语、16 组短对话和三章故事在本地运行。故事每完成一题就保存进度，每章首次通关奖励一颗星。家长报告显示最近七个本地日历日的校园字母按键数、准确率、完成练习项和接力完赛数。错音复习优先安排按错的项目，并在有合适词语时补充同音节练习。统计和复习记录随班级备份保存。

![校园故事](docs/screenshots/story.png)

练习与报告由 `web/life.js` 和 `web/life.css` 实现，复用班级输入和存档。运行 `node tests/life.cjs` 验证第三阶段功能。

## 快乐校园

![校园地图](docs/screenshots/campus.png)

点击校门向同学和老师问好，点击操场邀请同学跳绳，点击教学楼进入「我的班级」。换装小屋可为每个人挑选头像、上衣、裤裙、鞋子和配饰。「装扮教室」中依次选择两个座位即可交换，支持跨页。新地图和操场使用本地插画，配乐「早安校园」由 Web Audio 合成。

![操场找朋友](docs/screenshots/playground.png)

每天问候 5 人、邀请 3 名同学、分发 5 本作业，每项以实际可参与人数为上限。每项每天最多获得一颗星，累计 1 至 4 颗星依次解锁樱花、海洋、星空和彩虹装饰。星星不会消耗。旧名单自动沿用，新字段随班级备份保存。校园界面在 `web/campus.js` 和 `web/campus.css`，回归测试运行 `node tests/campus.cjs`。

![换装小屋](docs/screenshots/wardrobe.png)

人物在换装、教室和操场共用 `web/characters.js` 中的分层 SVG。头像按下巴中心定位。32 款头像由两张本地原创人物图提供，手选头像与自动分配的形象分开保存。支持 7 款上衣、10 种配色、裤裙和鞋子独立选择、8 款发饰。随机搭配会保留头像。

![服装预览](docs/screenshots/outfits.png)

## 我的班级

![我的班级 · 分发作业](docs/screenshots/classroom.png)

从「快乐校园 → 我的班级」进入示例教室。直接打出任意姓名的拼音自由点名，或点选人物跟打。课堂点名按名单顺序练习，分发作业随机抽取同学，每人一本。每次拼对会点亮合影中的人物，点击未点亮的人物可单独练习。支持跟打、默写和临时提示。

「管理名单」可逐个添加或从 Excel 粘贴姓名、性别、身份、可选拼音。使用本地 pinyin-pro 3.29.5（MIT）生成读音，保存前可校音。班级档案和合影进度使用独立的本地存储项 `petalType.classroom.v1`，支持 JSON 备份恢复。教室与人物图由图像生成工具创作。班级交互与样式在 `web/classroom.js` 和 `web/classroom.css`，测试运行 `node tests/classroom.cjs`。

## 界面预览

| 打字闯关 | 词语练习 | 海风赛车 |
| :---: | :---: | :---: |
| ![打字闯关中的指法与键盘提示](docs/screenshots/typing.png) | ![英语词语练习与输入进度](docs/screenshots/vocabulary.png) | ![海风赛车限时挑战](docs/screenshots/racing.png) |

- **打字闯关** 16 关覆盖 26 个字母、分号和空格。小手图示与键盘一起提示。最后两关练习短词与拼音字母，不负责汉字转换。
- **词语练习** 一至五年级上、下册，英语 850 条、语文拼音 576 条，包含跨册复习。默认三年级上册，可选择整册或分组。每轮 5 词，支持跟打、默写、提示、错词复习及按组续练。完成后可把当前选词范围带入限时挑战。
- **音乐小屋** 12 首小曲，包括《小星星》《欢乐颂》《两只老虎》。示范带节奏，演奏只判断音序。可切换记忆模式，使用八音盒、钢琴、竖琴或长笛的合成音色。
- **小小作曲家** 3 张乐谱，各保存最多 32 个音及输入间隔。能回放、撤销及恢复最近清空的乐谱。
- **游戏乐园** 保留星星接住啦、青蛙跳荷叶、小猫快递员，新增海风赛车和花园保卫战。每款游戏有 3 档难度，共 15 枚奖章。按游戏和难度保存记录，经典游戏记最高分，限时挑战记获奖时的最高键速。离开游戏会结束本局。
- **限时挑战** 两款新游戏都可选字母、英语单词或中文拼音。3 秒预备后开始。赛车要先于 30 秒冲线的蓝车到达终点，花园要在三波进攻后还有爱心。完成目标且准确率达到 90% 即获奖。三档目标从每分钟 30、60、90 个正确键起步，每次可增加 6 键，最高 180 键。Esc 可暂停或继续，切出窗口自动暂停。
- **原创配乐** 设置中可启用跟随场景，也可单独选择 7 段循环背景音乐中的一段。音乐小屋单独播放琴声。
- **我的花园** 每一关和每首曲子首次完成奖励一朵花，共 28 朵。浇水练习每次生成 8 个目标键，优先练习之前按错的键。
- **本地存档** WebView2 使用 `petalType.v4`，首次启动优先读取同一用户的 `petalType.v3`，找不到时读取 `petalType.v2`。早期版本的存档保持独立。累计准确率统计打字关卡、词语练习、乐曲练习和浇水。长按重复、示范、创作、游戏不计入。限时挑战单独计算本局准确率。

详见 [家长指南](家长指南.txt) 和 [构建及 Windows 验收](BUILD.md)。应用采用 Go、Wails v2 和 WebView2，资源嵌入 Windows x64 单文件。练习不依赖账户、网络或后台服务。

## 上海小学选词范围

参考上海市教委 2026 年春季和秋季用书目录，并结合公开复习资料和主题补充编写。不同学校的教材版本可能不同，目录也不提供逐课词表。年级、册次和分组供家长挑选练习范围，无法保证与学校课本逐词一致。详见[英语选词说明](英语选词说明.md)与[语文选词说明](语文选词说明.md)。

使用英文输入法按字母键，不区分大小写。中文拼音不用打声调或空格，ü 用 V，例如“旅行”显示 lǚ xíng，输入 `lvxing`。

## 参考调研

| 项目 | 观察 | 花瓣打字的取舍 |
| --- | --- | --- |
| [KTouch 指法教学](https://github.com/KDE/ktouch/blob/master/doc/index.docbook#L282-L292) 和 [准确率说明](https://github.com/KDE/ktouch/blob/master/doc/index.docbook#L639-L654) | 从定位凸点、手指分工、归位开始，强调准确性 | 以手指和高亮键配对教学，孩子可以放慢速度。累计准确率放在设置中。 |
| [Tux Typing](https://github.com/tux4kids/tuxtype/blob/master/README#L26-L51) | 将按键变成帮助伙伴吃鱼的动作，同时提供分步指法练习 | 按对让小猫跳起，每一小段有可见的花园奖励，保留反复尝试机会。 |
| [GCompris 键盘活动](https://github.com/KDE/gcompris/blob/master/src/activities/keyboard_training/ActivityInfo.qml#L16-L23) 和 [节奏活动](https://github.com/KDE/gcompris/blob/master/src/activities/play_rhythm/ActivityInfo.qml#L28-L37) | 单键目标，听示范，可调速和逐步收起提示 | 先听、再弹、再试记忆。只检查音序，孩子自行决定速度。 |

上表是产品设计参考。没有复制这些项目的程序、角色或音乐。三首经典曲使用公版旋律的简短改编。草地背景由图像生成工具创作，小猫、花朵及按键图形用 SVG 或 CSS 绘制，声音由 Web Audio 合成。设计尚未经过儿童实地试用。

## 开发和验证

- 客户端入口为 `main_windows.go`。执行 `go run ./build` 生成 `dist/PetalType.exe`。
- `web/` 是全部界面资源，课程与曲谱在 `lessons.js`，交互在 `app.js`，配乐在 `audio.js`，创作在 `studio.js`，游戏在 `arcade.js` 与 `rush.js`，游戏场景在 `art/`。词语练习在 `vocab.js`，筛选逻辑在 `school.js`，两科数据在 `english.js` 和 `chinese.js`。浏览器内也可单独打开 `web/index.html` 预览，浏览器存档独立。
- 自动测试需要 Node.js 和 Playwright。可用 `npm install --no-save --package-lock=false playwright` 及 `npx playwright install chromium` 准备环境。依次执行 `node tests/smoke.cjs`、`node tests/play.cjs`、`node tests/rush.cjs` 和 `node tests/words.cjs`，也可通过环境变量 `CHROMIUM_PATH` 指定本机 Chromium。测试在内存中加载本地资源，覆盖所有关卡、指法提示、存档恢复、花园、记忆挑战、静音示范、浇水复习、存档升级、游戏成绩、限时挑战的倒计时和暂停、两科十册的选择、默写与复习。执行 `node tests/capture-readme.cjs` 可重新生成 README 中的三张界面截图。
- 当前版本已在 Windows 环境构建，并用 Chromium 验证交互流程。Windows 真机启动、DPI 和扬声器效果仍需实测。测试版未签名。
