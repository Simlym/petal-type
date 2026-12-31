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

## 替换窗景

`web/art/arcade/room.webp` 是空房间，`view.webp` 是独立的社区插画。可以在 `.arcadeRoom` 上设置 CSS 变量 `--community-view` 为另一幅本地图片的 url，或用 `--community-light` 设置滤镜，例如 `brightness(.75) sepia(.2)`。这两个变量只影响窗外，不会改变机台亮度。

## 验证

运行 `node tests/game-center.cjs` 检查现有机台与背景，再运行 `node tests/arcade-extension.cjs` 检查临时第八台、拖动、键盘、成绩与少量机台居中。发布新游戏时同步更新测试中的固定名单和奖章数量预期。安装环境如禁止直接打开本地 HTML，可用 `ARCADE_TEST_URL` 指向本机静态服务的首页。
