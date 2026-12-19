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
const fingerFor = key => ['QAZ', 'WSX', 'EDC', 'RFVTGB', 'YHNUJM', 'IK,', 'OL.', 'P;/', ' ']
  .findIndex(group => group.includes(key))
