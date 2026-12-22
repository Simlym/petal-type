// Each page has eight targets. A space in the sequence means a real spacebar press.
const lessons = [
  ['食指找朋友', 'FJJFFJFJ', '两只食指分别放在 F 和 J 的小凸点上吧！', '樱花'],
  ['中指来敲门', 'DKKDFDJK', '两根中指放在食指旁边，找到 D 和 K。', '雏菊'],
  ['无名指跳舞', 'SLLSDSKL', '无名指轻轻按，不用使劲哦。', '风铃草'],
  ['小指打招呼', 'A;;ASAL;', '右手小指放在 L 旁边的分号键上。', '小桃花'],
  ['伸一伸食指', 'FGFJHJGH', '食指向中间走一步，再回到 F 和 J。', '向日葵'],
  ['排排坐', 'ASDFJKL;GHFLAGAS', '手指按完就回到中间这一排。', '铃兰'],
  ['食指摘星星', 'FRFJUJRU', '从 F 和 J 出发，食指往上走。', '绣球花'],
  ['两片小树叶', 'FTFJYJTY', '食指向上，往键盘中间靠一靠。', '芙蓉'],
  ['中指搭桥', 'DEDKIKEI', '左右中指抬起来，试试上一排。', '紫罗兰'],
  ['蜗牛散步', 'SWSLOLWO', '无名指从 S 和 L 出发，向上走。', '月季'],
  ['云朵两头', 'AQA;P;QP', '小指探一探字母键最上排的两头。', '蓝星花'],
  ['食指潜水', 'FVFJMJVM', '食指往下探一探，按完就回来。', '金盏花'],
  ['小船靠岸', 'FBFJNJBN', '左手食指找 B，右手食指找 N。', '山茶花'],
  ['草地寻宝', 'DCDSXSAZAXCZDCZA', '左手中指按 C，无名指按 X，小指按 Z。', '蒲公英'],
  ['拇指登场', 'CAT DOG SUN SKY ', '拇指轻轻按一下最长的空格键。', '百合'],
  ['拼音小花园', 'HUA CAO XIAO MAO', '花、草、小猫，按字母拼一拼它们的读音！', '三色堇']
].map(([title, keys, hint, prize]) => ({title, keys, hint, prize}))

// Append only. The original sixteen indices are used in saves and flower pots.
const chapters = ['指法启蒙','上下排与空格','字母接力','数字与标点','英语单词','拼音词组','英语短句','古诗跟打','盲打起步','综合挑战']
function extend(hint, lines) {
  for (const line of lines.trim().split('\n')) {
    const [title,...parts]=line.split(' ')
    const i=lessons.length
    const prize='春夏秋冬晨暮月星云虹'[Math.floor(i/10)]+['兰','梅','菊','莲','葵','藤','竹','棠','桃','梨'][i%10]
    lessons.push({title,keys:parts.join(' '),hint,prize})
  }
}
extend('每个单词后按一次空格，最后一个除外。',`
森林小队 FOX OWL DEER
池边漫步 DUCK FISH FROG
七彩画笔 RED BLUE GREEN
水果拼盘 APPLE PEAR PLUM`)
extend('用对应的手指敲击，敲完回到基准键。',`
左手小路 QAZ WSX EDC RFV
右手小路 UJM IKI OLO PLP
中间桥梁 TGB YHN BGT NHY
邻居串门 ASDF GH JKL
上下楼梯 QA ZA WS XS ED CD
左右接力 QP WO EI RU TY
回家路线 FRF FVF JUJ JMJ
难找的字母 ZEBRA QUIZ BOX
字母列车 ABCDEFGHIJKLM
字母终点 NOPQRSTUVWXYZ`)
extend('手指向上够数字，逗号用右手中指，句号用右手无名指。',`
左手数数 12345 54321
右手数数 67890 09876
数字配对 10 29 38 47 56
日期卡片 2026/06/01
小小门牌 A12 B34 C56 D78
逗号停顿 CAT, DOG, PIG
句号到站 HI. HELLO. BYE.
分号桥梁 A;B C;D E;F
分数蛋糕 1/2 1/3 1/4 1/5
购物清单 2 PENS, 3 BOOKS.`)
extend('先读一遍，再按单词的节奏敲键。',`
一家人 MOM DAD BABY
文具盒 PEN RULER ERASER
早餐时间 MILK EGG BREAD
天气预报 SUNNY RAINY WINDY
身体部位 HAND ARM FACE
校园一角 DESK CHAIR BOARD
玩具屋 BALL KITE TRAIN
运动会 RUN JUMP SWIM
动物园 TIGER PANDA LION
四季 SPRING SUMMER AUTUMN WINTER`)
extend('按拼音输入，音节间按空格，ü 用 V。',`
小朋友 XIAO PENG YOU
绿叶 LV YE
快乐 KUAI LE
学校 XUE XIAO
图书馆 TU SHU GUAN
小星星 XIAO XING XING
白云蓝天 BAI YUN LAN TIAN
山清水秀 SHAN QING SHUI XIU
鸟语花香 NIAO YU HUA XIANG
春暖花开 CHUN NUAN HUA KAI`)
extend('留意句子的空格和标点，不区分大小写。',`
问候 GOOD MORNING.
我的名字 I AM LILY.
去学校 I GO TO SCHOOL.
好朋友 WE ARE FRIENDS.
看小猫 LOOK AT THE CAT.
小鸟飞 A BIRD CAN FLY.
下雨天 IT IS RAINING.
一起玩 COME AND PLAY WITH ME.
说谢谢 THANK YOU, MOM.
晚安 GOOD NIGHT, LITTLE STAR.`)
extend('一边读诗，一边按音节输入拼音。',`
床前明月光 CHUANG QIAN MING YUE GUANG
疑是地上霜 YI SHI DI SHANG SHUANG
举头望明月 JU TOU WANG MING YUE
低头思故乡 DI TOU SI GU XIANG
春眠不觉晓 CHUN MIAN BU JUE XIAO
处处闻啼鸟 CHU CHU WEN TI NIAO
夜来风雨声 YE LAI FENG YU SHENG
花落知多少 HUA LUO ZHI DUO SHAO
白日依山尽 BAI RI YI SHAN JIN
黄河入海流 HUANG HE RU HAI LIU`)
extend('目光留在题目上，靠 F 和 J 的凸点找到位置。',`
手指归位 ASDF JKL; FD JK
听风 WIND RAIN SNOW
找方向 LEFT RIGHT UP DOWN
读时钟 07.30 12.00 18.45
拼音接龙 HUA YUAN YUAN DING
双写字母 BOOK TREE GREEN
跳格练习 FOX JUMPS OVER
小小值日生 CLEAN THE DESK.
窗外景色 YU HOU CAI HONG
盲打小测 I CAN TYPE WELL.`)
extend('保持均匀节奏，先追求准确，再慢慢提速。',`
开学日 09/01 BACK TO SCHOOL.
课表 MATH, ART, MUSIC.
花园来信 DEAR LILY, HELLO.
种下种子 PLANT A LITTLE SEED.
浇水时间 WATER IT EVERY DAY.
雨后春笋 YU HOU CHUN SUN
百花齐放 BAI HUA QI FANG
欲穷千里目 YU QIONG QIAN LI MU
更上一层楼 GENG SHANG YI CENG LOU
毕业花园 100 FLOWERS IN MY GARDEN.`)

// Keep the first three songs and their original fingerings for saved games.
// Each beat value gives the length of one note in quarter-note units.
const starterSongs = [
  ['猫咪散步', 'FFJFJJFJ', 'FJ', [0, 4], '音符花',
    [1, 1, 1.5, .5, 1, .5, .5, 2]],
  ['雨滴叮咚', 'DFJKJFDFFJKKJFFD', 'DFJK', [0, 2, 4, 5], '雨露花',
    [.5, .5, 1, 2, .5, .5, 2, 1, .5, .5, 1, 2, 1, .5, .5, 2]],
  ['花园舞会', 'ADJLKJFDASDFJKL;;LKJFDJA', 'ASDFJKL;', [0, 1, 2, 3, 4, 5, 6, 7], '星光花',
    [1, 1, 1, .5, .5, 1, .5, .5, .5, .5, .5, .5, 1, .5, .5, 2, .5, .5, .5, .5, 1, .5, .5, 2]]
].map(([title, keys, range, notes, prize, beats]) => ({
  title, keys, range, prize, beats,
  pitches: [...keys].map(key => notes[range.indexOf(key)]),
  hint: '先听一听，再按彩色音符，弹出你的旋律！'
}))

// Numbered notation: 1 = C4, 8 = C5. Keep one keyboard layout from song 3 on.
function score(title, prize, hint, phrases) {
  const keyboard = 'ASDFJKL;'
  const pitches = phrases.flatMap(([notes]) => [...notes].map(n => Number(n) - 1))
  const keys = pitches.map(pitch => keyboard[pitch]).join('')
  const range = [...keyboard].filter(key => keys.includes(key)).join('')
  return { title, prize, hint, keys, range, pitches, beats: phrases.flatMap(([, rhythm]) => rhythm) }
}

const starLine = [1, 1, 1, 1, 1, 1, 2]
const marchLine = [1, 1, 1, 1, 1, 1, 1, 1]
const songs = [
  ...starterSongs,
  score('小布谷', '铃铛花', '布谷，布谷！听见小鸟一高一低的叫声了吗？', [
    ['5353', [1, 1, 1, 1]], ['65353', [.5, .5, 1, 1, 1]],
    ['5252', [1, 1, 1, 1]], ['53211', [.5, .5, 1, 1, 1]]
  ]),
  score('小星星', '满天星', '每一句的最后一个音，让它多亮一拍吧。', [
    ['1155665', starLine], ['4433221', starLine],
    ['5544332', starLine], ['5544332', starLine],
    ['1155665', starLine], ['4433221', starLine]
  ]),
  score('小兔跳跳', '兔耳花', '短短、长，短短、长。跟小兔一起跳！', [
    ['131355', [.5, .5, 1, .5, .5, 1]], ['242466', [.5, .5, 1, .5, .5, 1]],
    ['353585', [.5, .5, 1, .5, .5, 1]], ['432151', [.5, .5, 1, .5, .5, 1]]
  ]),
  score('两只老虎', '虎斑百合', '两只小老虎轮流唱，每一句都唱两遍哦！', [
    ['12311231', marchLine], ['345345', [1, 1, 2, 1, 1, 2]],
    ['565431', [.5, .5, .5, .5, 1, 1]], ['565431', [.5, .5, .5, .5, 1, 1]],
    ['151151', [1, 1, 2, 1, 1, 2]]
  ]),
  score('月亮摇篮', '月光花', '轻轻数一、二、三，摇一摇月亮的小床。', [
    ['13585', [1, 1, 1, 2, 1]], ['653232', [1.5, .5, 1, 1, 1, 1]],
    ['13586', [1, 1, 1, 2, 1]], ['54321', [1.5, .5, 1, 1, 2]]
  ]),
  score('欢乐颂', '郁金香', '听一听，两段开头一样，结尾哪里不同呢？', [
    ['33455432', marchLine], ['1123322', [1, 1, 1, 1, 1.5, .5, 2]],
    ['33455432', marchLine], ['1123211', [1, 1, 1, 1, 1.5, .5, 2]]
  ]),
  score('萤火夜航', '萤火花', '跟着三点闪光，滑到一个长音上。', [
    ['1356', [.5, .5, .5, 1.5]], ['8653', [.5, .5, .5, 1.5]],
    ['2352', [.5, .5, .5, 1.5]], ['1531', [.5, .5, .5, 1.5]],
    ['1356', [.5, .5, .5, 1.5]], ['5686', [.5, .5, .5, 1.5]],
    ['6532', [.5, .5, .5, 1.5]], ['351', [.5, .5, 2]]
  ]),
  score('纸飞机', '云朵花', '听到长音，就想象飞机在空中打了个转。', [
    ['1587', [1.5, .5, 1, 1]], ['6365', [1.5, .5, 1, 1]],
    ['5764', [1.5, .5, 1, 1]], ['225', [1, 1, 2]],
    ['1587', [1.5, .5, 1, 1]], ['6865', [1.5, .5, 1, 1]],
    ['4323', [1.5, .5, 1, 1]], ['251', [1, 1, 2]]
  ]),
  score('彩虹列车', '彩虹花', '从左到右爬上彩虹桥，再从另一头滑下来。', [
    ['12345678', marchLine], ['858756', [.5, .5, 1, .5, .5, 1]],
    ['87654321', marchLine], ['151323', [.5, .5, 1, .5, .5, 1]],
    ['135865', [.5, .5, 1, .5, .5, 1]], ['4321', [.5, .5, 1, 2]]
  ])
]

const fingers = ['小指', '无名指', '中指', '食指', '食指', '中指', '无名指', '小指', '拇指']
const fingerFor = key => ['QAZ1', 'WSX2', 'EDC3', 'RFVTGB45', 'YHNUJM67', 'IK,8', 'OL.9', 'P;/0', ' ']
  .findIndex(group => group.includes(key))
