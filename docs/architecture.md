# 花瓣打字架构与复用指南

按 `604ca6f` 的代码核对。本文说明已有实现和接入边界，末尾单列改进建议。新增机台的注册示例见[游戏中心扩展指南](arcade.md)。

**新增一款键盘游戏时，先看能否接入普通游戏框架。** 五款普通游戏已共用一套输入、暂停和结算流程。另两款限时挑战也复用同一个成绩服务。新增玩法通常只需实现题面、按键判定、得分和进度。

## 一、从启动到一次作答

`main_windows.go` 通过 `go:embed web` 把前端打包进 Windows 程序，由 Wails 提供资源，WebView2 显示页面。`photos_windows.go` 的 `PhotoStore.Save` 负责照片导出。日常进度由前端按档案保存在本机。

`web/index.html` 使用按文档顺序执行的 `defer` 脚本。各文件通过全局名称、闭包和传入的回调合作。以下路径省略 `web/`。

```mermaid
flowchart TD
  A["index.html 加载脚本并注册游戏"] --> B["app.js 读取当前档案并校验游戏记录"]
  B --> C["Profiles.start → Learning.open → Daily.init"]
  C --> D["showPage 进入校园"]
  D --> E["campus.js 游戏中心建筑"]
  E --> F["Arcade.mount → ArcadeLobby.render"]
  F --> G["普通游戏 play.init / play.key"]
  F --> H["限时挑战 Rush.open"]
  H --> I["花园保卫战入口 → GardenStory.open"]
  G --> J["每次有效输入 Learning.press"]
  H --> J
  I --> J
  G --> K["整局成绩 GameRecords.finish"]
  H --> K
  I --> L["绘本关卡星级、种子和无尽波次"]
```

- **注册先于读档。** `arcade-lobby.js` 定义目录，`arcade.js` 注册内置机台并调用 `registerPicnicGames`。独立机台脚本放在 `arcade.js` 之后、`app.js` 之前。`app.js` 会按目录过滤旧成绩及限时目标，注册过晚可能使记录在下次保存时丢失。
- **页面负责退出。** `app.js` 的 `showPage` 在切换时调用 `Classroom.leave`、`Arcade.leave` 或 `Studio.stop`。种植园属于校园场景，基础练习、浇水和演奏共用练习面板。
- **按键集中分发。** `app.js` 处理弹窗、重复键、输入法和 Esc，再按页面分发。游戏内由 `Arcade.key` 先检查绘本和限时模式，再将按键交给当前普通玩法。新增普通游戏通过 `play.key` 接收输入，避免重复监听全局键盘。

## 二、按任务查找已有能力

| 要做的事 | 先查哪里 | 复用边界 |
| --- | --- | --- |
| 加机台、难度和大厅入口 | [arcade-lobby.js](../web/arcade-lobby.js) 的 `ArcadeCatalog`、`ArcadeLobby` | `art` 是存档身份。展示名称、排序和图片可以变，已有标识要保持稳定 |
| 取教材、导入词表 | [school.js](../web/school.js)、[materials.js](../web/materials.js)、[workbook.js](../web/workbook.js) | `School.pool()` 跟随当前课程，`School.bank(lang)` 包含该语种的自定义词库。工作簿读取和词条校验已有实现 |
| 自选题目和预览 | [game-bank.js](../web/game-bank.js)、[bank-picker.js](../web/bank-picker.js) | `choice → resolve → draw` 依次读取选择、解析题库、生成队列。经典模式返回空题库引用，空题库对象则要提示重新选择 |
| 按表现调节难度 | [arcade-pace.js](../web/arcade-pace.js) | `ArcadePace.create` 生成本局状态。玩法决定如何使用等待时间、选项上限和下一题排序 |
| 记录一次输入、安排复习 | [learning.js](../web/learning.js)、[daily.js](../web/daily.js) | `Learning.press` 处理按键、错词、音节及重试。`Daily` 组织每日推荐与针对练习 |
| 比较成绩、发游戏奖章 | [records.js](../web/records.js) | `PracticeStats` 计算键速、准确率和统计汇总。`GameRecords` 读写整局纪录、合并奖章、显示纪录表 |
| 查看学习趋势 | [report.js](../web/report.js)、[learning.js](../web/learning.js) | 家长报告使用学习档案。单局最高分不能替代累计学习统计 |
| 做词语、短文练习 | [vocab.js](../web/vocab.js)、[passage.js](../web/passage.js) | 保留各自进度和纠错逻辑，共用教材与学习记录 |
| 组织校园活动 | [classroom.js](../web/classroom.js)、[campus.js](../web/campus.js)、[life.js](../web/life.js) | `Classroom.mount` 组装地图、角色、同学录、课表和校园生活。活动通过传入的 `begin`、`saveClass` 等回调协作 |
| 加入教学与互动 | [school-roles.js](../web/school-roles.js)、[teacher.js](../web/teacher.js)、[grading.js](../web/grading.js) | 身份与活动入口、教师互动、作业批改分属不同模块。测试要先选对身份 |
| 管理音效、演奏和创作 | [audio.js](../web/audio.js)、[music-room.js](../web/music-room.js)、[studio.js](../web/studio.js) | `PetalAudio` 提供播放能力，音乐小屋负责入口，创作台管理录制、播放和 `state.composition` |

## 三、七台游戏机实际共用到哪一层

| 机台 | 运行与结果页 | 选题、节奏 | 整局纪录 |
| --- | --- | --- | --- |
| 星星接住啦、青蛙跳荷叶 | `arcade.js` | 玩法自行生成目标，使用学习优先级 | `GameRecords.finish` |
| 小猫快递员 | `arcade.js` | 经典题目用 `GameBank.mail`，自选练习可自动调节 | 同上 |
| 水果消消乐、键盘打地鼠 | `picnic.js` 实现玩法，`arcade.js` 提供外层流程 | 经典键池由玩法管理，自选练习可自动调节 | 同上 |
| 海风赛车、花园保卫战快速挑战 | `rush.js` | `School.controls` 选课，按机台和档位保存目标键速 | 同上 |
| 花园保卫战内的绘本冒险 | `story.js`、`story-battle.js` | 使用课程题目、错题和关卡规则 | 独立保存星级与最高波次，不增加机台奖章数 |

### 结算分工

1. **每次按键。** 普通玩法调用传入的 `record(char,target,item,offset)`，框架更新本局计数并调用 `Learning.press`。同一题改错时保留 `attempt`。限时和绘本各自计算输入时长后也调用学习服务。主动离开仍可能留下学习记录，但不会生成一局完整成绩。
2. **决定通关。** 普通玩法更新 `round.progress`，达到目标且 `busy` 为假时自动结算。限时挑战要求达到目标且准确率至少 90%，并用 `Learning.finishClock` 补上最后一次输入到结束之间的有效时间。
3. **保存成绩。** `GameRecords.finish` 更新局数和最近一局。只有通关才比较最佳成绩及最高准确率，最快键速还要求准确率至少 90%。普通游戏优先比分数，限时游戏优先比正确键速。调用者使用返回的 `earned`、`improved`、`result`、`best`，避免二次结算。
4. **展示和奖励。** 普通游戏与限时挑战各有结果页、重玩和升级操作。符合条件的正确按键由 `Learning.press` 累计，满十次尝试调用 `Classroom.typingCoin`。绘本由 `GardenStory` 判定关卡星级并调用 `Classroom.grantSeeds`。这些奖励各有触发时机，结果页重复打开不能再发一遍。

### 接入一款新游戏

- **按目标数通关**，优先选 `play.init / play.key / play.tick`。即使有倒计时或消除动画，也可以参照 [picnic.js](../web/picnic.js) 使用共享时钟。只有需要独立开局、胜负和结束流程时再评估 `open` 模式。注册 `open` 后还要检查按键、暂停、离开和主题分发，当前框架显式识别 Rush 和 GardenStory。
- **需要自选练习**，注册 `bank:true`，实现经典、单键、整词三条路径。框架负责检查空题库和创建 `round.pace`，玩法负责实际使用 `GameBank.draw`、`adjustNext` 或 `pace.duration` 等接口。仅加注册字段不会自动替换玩法题目。
- **可暂停的动画**，用 `tick(round,dt)` 的有效毫秒数推进。等待期间设 `busy` 阻止输入和提前结算。参考水果的 `showChoices` 在恢复作答时校准 `origin`，否则动画会拖低键速。超时只通知难度模块，避免虚构一次错误按键。
- **验收**，覆盖旧档加载、选题为空、输入错误、暂停恢复、动画中退出、正常通关、重玩和重复得章。具体示例及各档阈值见[扩展指南](arcade.md)。

## 四、角色动作与场景资源

| 场景 | 已有接口 | 调用方责任 |
| --- | --- | --- |
| 同学、老师、换装预览 | [characters.js](../web/characters.js) 的 `Characters.draw`、`Characters.react(host,mood,delay)` | 传入包含人物 SVG 的容器，动作支持 `clap`、`cheer`、`think`、`thanks`。用 `Characters.react(host)` 清除。参照 `teacher.js` 与 `campus.js` |
| 校园宠物、追逐活动 | [pet-motion.js](../web/pet-motion.js) 的 `PetMotion.mount`、[chase-motion.js](../web/chase-motion.js) 的 `ChaseMotion.student` | 返回 `step` 与 `rest`。由使用场景推进时间并响应暂停，参照 `campus-chase.js` |
| 页面陪伴猫 | [pet.js](../web/pet.js) 的 `Huahua`、[cat-motion.js](../web/cat-motion.js) 的 `catMotion` | 使用 Canvas 绘制，切换页面时由 `showPage` 调用 `Huahua.reset`。小猫快递员另用 `cat.svg` |

已有多处人物动作复用。若要让游戏结算出现老师或同学，优先在结果页把首次得章、刷新纪录等事件映射到现有动作，并处理关闭动画的设置。人物 SVG、校园宠物和 Canvas 陪伴猫的绘制方式各异，适合共用事件含义，保留各自的绘制接口。

**资源加载要分别看打包、请求和解码。** Windows 版嵌入整个前端，页面启动时已引入各业务脚本。大厅渲染机台图，普通游戏开局设置场景背景，校园首次进入街区时才构建街区内容。`cottage.js` 有局部图片预取，`fashion-show.js` 等待图片解码。资源目录大小不能直接推算启动内存。优化前可分别记录冷启动、首次进场、连续切换场景后的请求量、解码耗时和内存，再决定是否扩大预取或按需加载范围。

## 五、存档和隐私边界

通过 [profiles.js](../web/profiles.js) 的 `Profiles.store` 读写当前档案。访客使用内存，普通档案按身份隔离。新增持久化字段时先确定归属。

| 存储键 | 主要内容 | 修改时核对 |
| --- | --- | --- |
| `petalType.v4` | 设置、练习进度、自定义词库、游戏成绩、绘本进度、创作 | `app.js` 的读取、保存和重置。旧版 v2、v3 仍有读取路径 |
| `petalType.learning.v1` | 通用与校园学习记录、错题、到期时间、每日计划 | `Learning.valid/open/reset`，分别验证校园重置与全部重置 |
| `petalType.classroom.v1` | 班级名单、校园生活和角色数据 | `Classroom.playerRoster`、`saveClass`、`resetProgress` |
| `petalType.profiles.v1` | 档案目录 | 由 `Profiles` 管理，单个孩子的游戏设置放入本人的 v4 数据 |

- 游戏成绩以机台、难度和输入类型区分，例如 `road0.en` 与 `road0.en.bank`。两条纪录共用 `road0` 奖章。历史数值纪录 `state.records` 继续保留。
- `state.arcadeBank` 保存选择与开关。姓名题每局从花名册读取，记录时清空姓名文本并使用校园学习分区。处理自定义题面时用 `textContent`。
- 新增独立存储键时同步核对 `profiles.js` 的备份键列表、校验和恢复逻辑。仅重置校园与全部重置的入口都在 `app.js`，两者保留的内容不同。

## 六、重复实现与改进顺序

以下是维护建议，尚未改变运行逻辑。

| 顺序 | 现状与风险 | 建议及验证方式 |
| --- | --- | --- |
| 1 | `GameBank.shuffle`、`vocab.js`、`rush.js` 都复制后洗牌，`classroom.js` 原地洗牌 | 先测试输入数组是否被修改，再合并语义一致的版本。保留按顺序导入的词表 |
| 2 | `classroom.js`、`learning.js`、`materials.js`、`daily.js` 都有拼音处理，大小写与分隔处理各异 | 先固定 ü、声调、撇号、分词、人工读音与旧错词标识的样例，再提取共用转换步骤 |
| 3 | 普通游戏与限时游戏分别生成纪录提示、休息提醒和重玩按钮 | 复用已有结算返回值，提取展示逻辑。保留限时失败信息与加速按钮，验证一次结束只增加一局 |
| 4 | Rush、自选题库和绘本各自取题 | 可共享题目格式与筛选。赛车 `wordRace` 按目标键数拼整词，绘本按关卡推进，迁移时分别验证目标键数与关卡节奏 |
| 5 | 普通玩法与独立模式各有计时和退出处理 | 若再增加独立模式，先为按键、暂停、退出和主题建立统一接口，验证离开后无残留动画或重复输入 |

### 按改动选择回归测试

以下是测试入口索引，执行环境见 [README 的自动测试说明](../README.md#自动测试)。

| 改动 | 对应的 tests/ 下脚本 |
| --- | --- |
| 注册、布局、经典玩法 | `game-center.cjs`、`arcade-extension.cjs`、`play.cjs`、`picnic.cjs` |
| 选题、自动调节与计时 | `game-bank.cjs`、`arcade-bank.cjs`、`arcade-pace.cjs`、`arcade-adaptive.cjs` |
| 结算、限时与绘本 | `records.cjs`、`rush.cjs`、`story.cjs` |
| 存档、跨档案与备份 | `arcade-bank-save.cjs`、`profiles.cjs`、`upgrade.cjs`、`learning.cjs` |
| 角色、宠物、换装与社区 | `school-roles.cjs`、`teacher.cjs`、`campus-pet.cjs`、`wardrobe.cjs`、`community.cjs` |
