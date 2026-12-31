# 游戏中心扩展指南

游戏中心由房间、窗景、机台和交互控件四层组成。大厅每屏容纳五台，较少时居中，超过五台时支持横向拖动、按钮和键盘导航。机台按注册顺序排列。游戏名称和插图可以更新，已发布的 `art` 标识应保持不变，避免孩子原有的成绩、奖章和限时目标失去关联。

## 添加一个计分游戏

1. 把带透明通道、留白较少的竖版正面机台图放到 `web/art/arcade/<art>.webp`，把游戏背景放到 `web/art/<art>.webp`。也可以通过 `cabinet` 和 `background` 指定相对 `web/` 的资源路径。
2. 在 `web/arcade.js` 末尾的 `games` 数组注册玩法。也可以把独立脚本放到 `web/index.html` 的 `arcade.js` 之后、`app.js` 之前，通过 `ArcadeCatalog.register` 注册。注册必须早于读档。使用唯一的小写英文标识，可包含数字和连字符。
3. 实现每局的 `init(round)` 和 `key(char, round, record)`。使用 `record` 记录每次输入和目标键，框架会计算正确数、尝试次数与用时。玩法负责更新分数和进度，进度达到目标后框架负责结算、重玩与奖章。三档对应轻松、进阶、高手。

下面是一段最小示例，复用了现有插图。测试用的第八台机子只在测试页面注册。

```js
ArcadeCatalog.register({
  art:'practice-f', name:'寻找 F', unit:'次', line:'按 F 点亮星星',
  cabinet:'art/arcade/sky.webp', background:'art/sky.webp',
  goals:[3,5,7], modes:['按对 3 次','按对 5 次','按对 7 次'],
  play:{
    init(){ document.querySelector('#mission').textContent='按 F' },
    key(char,round,record){
      record(char,'F')
      if (char==='F') { round.score+=10; round.progress++ }
    }
  }
})
```

如需随游戏暂停的计时，在 `play` 上提供 `tick(round, dt)`。每帧收到自上一帧起经过的毫秒数，暂停期间不调用，返回真值会刷新分数并检查通关。消除动画期间可以设置 `round.busy` 暂停接收输入和结算，动画结束时清除它并返回真值。参见 `web/picnic.js` 和 `tests/picnic.cjs`。

普通游戏默认按字母记分，`subject(d)` 可返回 `letters`、`en` 或 `zh`。限时挑战使用 `timed:true`、`hint(d)` 和 `open(art,d,returnToLobby)`，按输入类型分别记录键速。现有赛车和保卫战共用 Rush。全新的独立计时玩法还需接入按键、暂停、离开和结算流程。

## 接入游戏题库

普通机台注册时设置 `bank:true`，机台就会出现在「练习内容」中。它需要同时支持以下三种情况。

- 经典玩法的 `round.bank` 为空，继续使用本机台的默认题目、目标和输入类型。
- 自选按键时 `round.subject === 'letters'`，每个 `item.keys` 为一个键，可能是数字或标点。可用 `round.bank.items` 构造可选目标。多个目标都合法时，错误输入无法确定目标，使用 `record(char,null)`。
- 自选词语时 `round.subject` 为 `en` 或 `zh`。用 `GameBank.draw(round.bank,round.goal)` 在开局生成整局题目，保留顺序词库的原顺序。可设置 `wordGoals:[3,4,5]` 按档统计拼完的词数，缺省沿用机台的计量单位。用 `GameBank.showKeys(box,item,offset)` 绘制下一键。题面 `item.text` 来自教材或本地档案，用 `textContent` 显示。

每次有效输入只调用一次 `record(char,target,item,offset)`，下标从零开始。词中输错或超时时保留当前下标和 `round.attempt`，以免重复登记错词。姓名由框架在写入校园学习档案前清除。没有可用题目时框架会返回选题弹窗。

`state.arcadeBank` 只保存选项，具体题目在每次开局时从本档案读取。经典成绩键如 `road0.en`，自选成绩键如 `road0.en.bank`，两者按 `road0` 合并奖章。限时挑战继续使用原有的 School 选书。

## 替换窗景

`web/art/arcade/room.webp` 是空房间，`view.webp` 是独立的社区插画。可以在 `.arcadeRoom` 上设置 CSS 变量 `--community-view` 为另一幅本地图片的 url，或用 `--community-light` 设置滤镜，例如 `brightness(.75) sepia(.2)`。这两个变量只影响窗外，不会改变机台亮度。

## 验证

运行 `node tests/game-bank.cjs` 检查抽题和教材。用 `node tests/arcade-bank.cjs` 与 `node tests/arcade-bank-save.cjs` 检查三款游戏、错题、存档兼容和档案隔离。

运行 `node tests/game-center.cjs` 检查现有机台与背景，再运行 `node tests/arcade-extension.cjs` 检查临时第八台、拖动、键盘、成绩与少量机台居中。发布新游戏时同步更新测试中的固定名单和奖章数量预期。安装环境如禁止直接打开本地 HTML，可用 `ARCADE_TEST_URL` 指向本机静态服务的首页。
