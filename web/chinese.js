// 分册词语练习。每行是一组，编排、选词依据及版本差异见《语文选词说明.md》。
window.SchoolChinese = (() => {
  const words = []
  function add(book, groups) {
    groups.forEach((line, i) => {
      const unit = '第' + '一二三四五六七八'[i] + '组 · ' + line.split('·')[0]
      for (const pair of line.split('、')) {
        const [text, pinyin] = pair.split('·')
        // 先保留 ü 的键位，再去声调和音节分隔符。
        const keys = pinyin.replace(/[üǖǘǚǜ]/g, 'v').normalize('NFD')
          .replace(/[\u0300-\u036f ]/g, '').toUpperCase()
        words.push({book, unit, text, pinyin, keys})
      }
    })
  }
  add('一上', [
    '天地·tiān dì、日月·rì yuè、山水·shān shuǐ、风云·fēng yún、小鸟·xiǎo niǎo、花朵·huā duǒ',
    '爸妈·bà mā、小马·xiǎo mǎ、木头·mù tou、大米·dà mǐ、大山·dà shān、土地·tǔ dì',
    '小鱼·xiǎo yú、白兔·bái tù、飞机·fēi jī、书包·shū bāo、老师·lǎo shī、同学·tóng xué',
    '秋天·qiū tiān、树叶·shù yè、天空·tiān kōng、江南·jiāng nán、莲叶·lián yè、四季·sì jì',
    '水果·shuǐ guǒ、苹果·píng guǒ、书本·shū běn、铅笔·qiān bǐ、红旗·hóng qí、国歌·guó gē',
    '影子·yǐng zi、朋友·péng you、尾巴·wěi ba、雨点·yǔ diǎn、太阳·tài yáng、松鼠·sōng shǔ',
    '明天·míng tiān、大海·dà hǎi、自己·zì jǐ、衣服·yī fu、学习·xué xí、长大·zhǎng dà',
    '雪地·xuě dì、竹叶·zhú yè、石头·shí tou、乌鸦·wū yā、蜗牛·wō niú、小草·xiǎo cǎo',
  ])
  add('一下', [
    '春风·chūn fēng、冬雪·dōng xuě、青蛙·qīng wā、生病·shēng bìng、飞鸟·fēi niǎo、眼睛·yǎn jing',
    '水井·shuǐ jǐng、主人·zhǔ rén、北京·běi jīng、广场·guǎng chǎng、伙伴·huǒ bàn、阳光·yáng guāng',
    '公鸡·gōng jī、小鸭·xiǎo yā、邻居·lín jū、快乐·kuài lè、游戏·yóu xì、音乐·yīn yuè',
    '故乡·gù xiāng、月光·yuè guāng、床前·chuáng qián、夜色·yè sè、端午·duān wǔ、粽子·zòng zi',
    '蜻蜓·qīng tíng、蝴蝶·hú dié、蚂蚁·mǎ yǐ、花园·huā yuán、朝霞·zhāo xiá、夕阳·xī yáng',
    '荷叶·hé yè、荷花·hé huā、浪花·làng huā、雨滴·yǔ dī、燕子·yàn zi、雷声·léi shēng',
    '文具·wén jù、铅笔·qiān bǐ、时间·shí jiān、闹钟·nào zhōng、大会·dà huì、兔子·tù zi',
    '棉花·mián hua、医生·yī shēng、星星·xīng xing、雪白·xuě bái、桃树·táo shù、西瓜·xī guā',
  ])
  add('二上', [
    '蝌蚪·kē dǒu、池塘·chí táng、孩子·hái zi、雨水·yǔ shuǐ、种子·zhǒng zi、办法·bàn fǎ',
    '海鸥·hǎi ōu、石桥·shí qiáo、松柏·sōng bǎi、木棉·mù mián、熊猫·xióng māo、农忙·nóng máng',
    '大象·dà xiàng、重量·zhòng liàng、画笔·huà bǐ、报纸·bào zhǐ、窗外·chuāng wài、头发·tóu fa',
    '瀑布·pù bù、黄山·huáng shān、奇石·qí shí、湖水·hú shuǐ、葡萄·pú tao、风景·fēng jǐng',
    '井口·jǐng kǒu、天边·tiān biān、晴朗·qíng lǎng、寒冬·hán dōng、葫芦·hú lu、可爱·kě ài',
    '洪水·hóng shuǐ、灾难·zāi nàn、扁担·biǎn dan、队伍·duì wu、泼水·pō shuǐ、花炮·huā pào',
    '山寺·shān sì、草原·cǎo yuán、海岸·hǎi àn、散步·sàn bù、雪人·xuě rén、白云·bái yún',
    '狐狸·hú li、老虎·lǎo hǔ、纸船·zhǐ chuán、风筝·fēng zheng、松鼠·sōng shǔ、公平·gōng píng',
  ])
  add('二下', [
    '春天·chūn tiān、柳枝·liǔ zhī、桃花·táo huā、礼物·lǐ wù、公园·gōng yuán、树苗·shù miáo',
    '足迹·zú jì、温暖·wēn nuǎn、爱心·ài xīn、劳动·láo dòng、碧绿·bì lǜ、波纹·bō wén',
    '山川·shān chuān、长江·cháng jiāng、春节·chūn jié、花灯·huā dēng、龙舟·lóng zhōu、美食·měi shí',
    '彩色·cǎi sè、森林·sēn lín、苹果·píng guǒ、精灵·jīng líng、公主·gōng zhǔ、飞机·fēi jī',
    '禾苗·hé miáo、图画·tú huà、教室·jiào shì、画纸·huà zhǐ、认真·rèn zhēn、脚步·jiǎo bù',
    '雷雨·léi yǔ、闪电·shǎn diàn、野外·yě wài、太空·tài kōng、北极星·běi jí xīng、方向·fāng xiàng',
    '围巾·wéi jīn、商店·shāng diàn、青蛙·qīng wā、泉水·quán shuǐ、花丛·huā cóng、纺织·fǎng zhī',
    '蓝天·lán tiān、野果·yě guǒ、世界·shì jiè、自由·zì yóu、结局·jié jú、光明·guāng míng',
  ])
  add('三上', [
    '早晨·zǎo chen、鲜艳·xiān yàn、服装·fú zhuāng、敬爱·jìng ài、国旗·guó qí、敬礼·jìng lǐ、安静·ān jìng、树枝·shù zhī、孔雀·kǒng què、跳舞·tiào wǔ、功课·gōng kè、放假·fàng jià',
    '明朗·míng lǎng、金黄·jīn huáng、雨珠·yǔ zhū、落叶·luò yè、排列·pái liè、歌唱·gē chàng、清凉·qīng liáng、颜料·yán liào、枫叶·fēng yè、邮票·yóu piào、菊花·jú huā、丰收·fēng shōu',
    '火柴·huǒ chái、围裙·wéi qún、火焰·huǒ yàn、蜡烛·là zhú、烛光·zhú guāng、旅行·lǚ xíng、草堆·cǎo duī、做梦·zuò mèng、救命·jiù mìng、消化·xiāo huà、光亮·guāng liàng、眼泪·yǎn lèi',
    '门板·mén bǎn、准备·zhǔn bèi、暴风雨·bào fēng yǔ、安心·ān xīn、睡觉·shuì jiào、主人·zhǔ rén、墙壁·qiáng bì、母鸡·mǔ jī、注意·zhù yì、蜘蛛·zhī zhū、漂亮·piào liang、因此·yīn cǐ',
    '母亲·mǔ qin、雨点·yǔ diǎn、船夫·chuán fū、羽毛·yǔ máo、翠绿·cuì lǜ、翠鸟·cuì niǎo、捕鱼·bǔ yú、蒲公英·pú gōng yīng、盛开·shèng kāi、玩耍·wán shuǎ、钓鱼·diào yú、观察·guān chá',
    '风景·fēng jǐng、优美·yōu měi、丰富·fēng fù、游动·yóu dòng、宝贵·bǎo guì、祖国·zǔ guó、海滨·hǎi bīn、渔民·yú mín、汽笛·qì dí、船队·chuán duì、花坛·huā tán、飞舞·fēi wǔ',
    '美妙·měi miào、音乐家·yīn yuè jiā、演奏·yǎn zòu、合奏·hé zòu、乐曲·yuè qǔ、乐器·yuè qì、轻快·qīng kuài、蚂蚁·mǎ yǐ、画册·huà cè、童年·tóng nián、呼吸·hū xī、翅膀·chì bǎng',
    '掌声·zhǎng shēng、文静·wén jìng、轮流·lún liú、讲台·jiǎng tái、角落·jiǎo luò、热烈·rè liè、动听·dòng tīng、勇气·yǒng qì、郊外·jiāo wài、欢快·huān kuài、谷粒·gǔ lì、诚实·chéng shí',
  ])
  add('三下', [
    '乌黑·wū hēi、活泼·huó pō、轻风·qīng fēng、吹拂·chuī fú、春光·chūn guāng、湖面·hú miàn、纤细·xiān xì、荷花·hé huā、清香·qīng xiāng、花瓣·huā bàn、姿势·zī shì、舞蹈·wǔ dǎo',
    '国王·guó wáng、骄傲·jiāo ào、谦虚·qiān xū、古代·gǔ dài、价值·jià zhí、池塘·chí táng、倒影·dào yǐng、欣赏·xīn shǎng、匀称·yún chèn、精美·jīng měi、机灵·jī ling、狮子·shī zi',
    '造纸术·zào zhǐ shù、记录·jì lù、保存·bǎo cún、经验·jīng yàn、原料·yuán liào、赵州桥·zhào zhōu qiáo、设计·shè jì、创举·chuàng jǔ、节省·jié shěng、智慧·zhì huì、才干·cái gàn、历史·lì shǐ',
    '芬芳·fēn fāng、艳丽·yàn lì、睡莲·shuì lián、苏醒·sū xǐng、展示·zhǎn shì、昆虫·kūn chóng、蜜蜂·mì fēng、辨认·biàn rèn、检查·jiǎn chá、准确·zhǔn què、沿途·yán tú、记忆·jì yì',
    '星空·xīng kōng、流淌·liú tǎng、秘密·mì mì、楼梯·lóu tī、相遇·xiāng yù、铃声·líng shēng、乘法·chéng fǎ、形状·xíng zhuàng、狐狸·hú li、面包·miàn bāo、花生·huā shēng、牛奶·niú nǎi',
    '水墨画·shuǐ mò huà、垂柳·chuí liǔ、浪花·làng huā、松树·sōng shù、清爽·qīng shuǎng、蘑菇·mó gu、表弟·biǎo dì、理发·lǐ fà、肥皂泡·féi zào pào、透明·tòu míng、飞越·fēi yuè、希望·xī wàng',
    '奇妙·qí miào、群星·qún xīng、光芒·guāng máng、冰柱·bīng zhù、模型·mó xíng、海底·hǎi dǐ、宁静·níng jìng、海参·hǎi shēn、轮船·lún chuán、地球·dì qiú、生物·shēng wù、火烧云·huǒ shāo yún',
    '布料·bù liào、交货·jiāo huò、笑话·xiào hua、夸奖·kuā jiǎng、提前·tí qián、服务·fú wù、衬衫·chèn shān、负责·fù zé、名声·míng shēng、手艺·shǒu yì、感动·gǎn dòng、松手·sōng shǒu',
  ])
  add('四上', [
    '奇观·qí guān、宽阔·kuān kuò、余波·yú bō、柔和·róu hé、鹅卵石·é luǎn shí、水稻·shuǐ dào',
    '豌豆·wān dòu、舒适·shū shì、灵巧·líng qiǎo、雷达·léi dá、技术·jì shù、奥秘·ào mì',
    '爬山虎·pá shān hǔ、叶柄·yè bǐng、触角·chù jiǎo、痕迹·hén jì、住宅·zhù zhái、洞穴·dòng xué',
    '上升·shàng shēng、滋润·zī rùn、雨露·yǔ lù、敬佩·jìng pèi、坚定·jiān dìng、著名·zhù míng',
    '牙齿·yá chǐ、掩护·yǎn hù、庞大·páng dà、奋力·fèn lì、纪念·jì niàn、鼓舞·gǔ wǔ',
    '顽皮·wán pí、表演·biǎo yǎn、角色·jué sè、排练·pái liàn、自信·zì xìn、自豪·zì háo',
    '严肃·yán sù、清晰·qīng xī、抱负·bào fù、胸怀·xiōng huái、赞叹·zàn tàn、响亮·xiǎng liàng',
    '管理·guǎn lǐ、干旱·gān hàn、迎接·yíng jiē、徒弟·tú di、灌溉·guàn gài、收成·shōu cheng',
  ])
  add('四下', [
    '屋檐·wū yán、装饰·zhuāng shì、和谐·hé xié、梦乡·mèng xiāng、河滩·hé tān、闪烁·shǎn shuò',
    '松脂·sōng zhī、恐龙·kǒng lóng、隧道·suì dào、纳米·nà mǐ、钢铁·gāng tiě、细胞·xì bāo',
    '繁星·fán xīng、波涛·bō tāo、嫩绿·nèn lǜ、节拍·jié pāi、白桦·bái huà、朝霞·zhāo xiá',
    '梅花·méi huā、淘气·táo qì、忠厚·zhōng hòu、警戒·jǐng jiè、京剧·jīng jù、敏捷·mǐn jié',
    '灿烂·càn làn、杜鹃·dù juān、气势·qì shì、宽广·kuān guǎng、石笋·shí sǔn、观赏·guān shǎng',
    '芦花·lú huā、铅笔·qiān bǐ、鬼脸·guǐ liǎn、敌人·dí rén、防备·fáng bèi、慌忙·huāng máng',
    '行驶·xíng shǐ、凌晨·líng chén、维持·wéi chí、秩序·zhì xù、岗位·gǎng wèi、调遣·diào qiǎn',
    '幸福·xìng fú、向日葵·xiàng rì kuí、柔嫩·róu nèn、丰硕·fēng shuò、踪迹·zōng jì、脸颊·liǎn jiá',
  ])
  add('五上', [
    '精巧·jīng qiǎo、适宜·shì yí、悠然·yōu rán、黄昏·huáng hūn、爱慕·ài mù、桂花·guì huā',
    '平衡·píng héng、协调·xié tiáo、商议·shāng yì、猎豹·liè bào、火箭·huǒ jiàn、隐蔽·yǐn bì',
    '酬谢·chóu xiè、珍宝·zhēn bǎo、叮嘱·dīng zhǔ、镇定·zhèn dìng、亲密·qīn mì、晚霞·wǎn xiá',
    '殿堂·diàn táng、象征·xiàng zhēng、建筑·jiàn zhù、漫游·màn yóu、宏伟·hóng wěi、博物馆·bó wù guǎn',
    '繁殖·fán zhí、煤炭·méi tàn、松鼠·sōng shǔ、玲珑·líng lóng、追逐·zhuī zhú、梳理·shū lǐ',
    '忙碌·máng lù、酷暑·kù shǔ、庙会·miào huì、彩排·cǎi pái、启迪·qǐ dí、毕业·bì yè',
    '黎明·lí míng、萤火虫·yíng huǒ chóng、大雁·dà yàn、榕树·róng shù、照耀·zhào yào、树梢·shù shāo',
    '英雄·yīng xióng、无限·wú xiàn、访问·fǎng wèn、书刊·shū kān、质朴·zhì pǔ、刊物·kān wù',
  ])
  add('五下', [
    '蝴蝶·hú dié、蜻蜓·qīng tíng、樱桃·yīng táo、锄头·chú tou、承认·chéng rèn、随意·suí yì',
    '委托·wěi tuō、预计·yù jì、呐喊·nà hǎn、神机妙算·shén jī miào suàn、胸膛·xiōng táng、武艺·wǔ yì',
    '汉字·hàn zì、字谜·zì mí、谐音·xié yīn、甲骨文·jiǎ gǔ wén、书法·shū fǎ、字典·zì diǎn',
    '锻炼·duàn liàn、眷恋·juàn liàn、尊重·zūn zhòng、熟练·shú liàn、慈祥·cí xiáng、荣幸·róng xìng',
    '摔跤·shuāi jiāo、威严·wēi yán、粉刷·fěn shuā、绝活·jué huó、衔接·xián jiē、屏障·píng zhàng',
    '赏识·shǎng shí、引荐·yǐn jiàn、航行·háng xíng、桅杆·wéi gān、海鸥·hǎi ōu、瞄准·miáo zhǔn',
    '纵横·zòng héng、停泊·tíng bó、码头·mǎ tóu、骏马·jùn mǎ、辽阔·liáo kuò、灯塔·dēng tǎ',
    '拇指·mǔ zhǐ、接触·jiē chù、纽扣·niǔ kòu、渺小·miǎo xiǎo、享乐·xiǎng lè、团结·tuán jié',
  ])
  return words
})()
