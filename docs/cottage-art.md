# 成长小屋插画

使用内置 ImageGen 生成，游戏通过 CSS 定位显示图集中的各个场景和家具。以下是两次生成使用的提示词。

## [四间房的背景](../web/art/cottage-rooms.png)

A single GAME BACKGROUND ATLAS, LANDSCAPE 3:2 ratio divided into exactly 2 columns x 2 rows of FOUR equal sized landscape background scenes, edge to edge no gutters no borders, split at exact halfway vertically and horizontally. Gorgeous richly detailed hand painted watercolor and gouache children's picture book, cozy cottage, warm honey oak floors, apricot peach ivory, mint sage trim, glowing beams of morning sunlight, soft brown ink whimsical linework, charming and polished, fine brush texture. These are backgrounds for a decorating game. ALL FOUR seen straight ahead like a stage with back wall and floor, slight downward perspective, lower 42 percent in each quadrant MUST be OPEN empty sunny floor for placing furniture. Architecture and built-ins richly detailed around upper perimeter. No people or animals, no UI, no typography, no lettering. Top left: cozy little girl's attic bedroom, exposed timber rafters, pink gingham curtains, star string lights, cherry blossoms outside arched window, small built-in bed with fluffy peach quilt at far left and pillows, leave right wall space. Top right: lush outdoor cottage balcony veranda, picket railing, hanging wisteria and morning glories, view of dreamy rolling hills and quaint distant school bell tower, blue sky. Bottom left: adorable pet playroom, pale mint walls cream paw motif wallpaper, heart garlands, round sunny window, built-in arched little pet sleeping nook on left with striped cushions, climbing platforms on side wall. Bottom right: splendid honor wall room, rich buttery wood built-in shelves flanking a broad central green felt framed bulletin board with golden laurel trim, small trophies books and medals on shelves, festive pennants at top. Each of 4 images full bleed.

## [透明家具图集](../web/art/cottage-items.png)

Single transparent PNG sprite sheet, square format. Exactly 4 columns and 4 rows of 16 individual beautifully hand painted watercolor and gouache storybook cottage furniture props, warm honey oak and dusty rose, mint, cream, sunny highlights, delicate dark brown ink outlines, subtle dimensional depth, detailed cozy picture book style. Consistent front views from slightly above. NO background, no text, no lines between cells, no cast shadows. Each object completely isolated and centered in its own equal square cell, generous clear margins on every side, completely visible, no overlap. Row 1 left to right: oak writing desk with pencil cup and open book, low bookcase full of colorful books, plush pink scalloped reading armchair, cream wooden nightstand with glowing yellow lamp. Row 2: flower planter box with pink tulips, blue watering can with daisy, wicker garden swing seat with cream canopy on freestanding wood frame, potted dwarf lemon tree. Row 3: round turquoise pet bed with pillow, fish-shaped pet food bowl, sisal cat climbing tower, basket full of stuffed toys. Row 4: large gold cup on wood pedestal with ruby, red and gold framed star medal, vintage standing globe with wooden base, small round mint alarm clock with twin bells. Carefully follow 4x4 evenly spaced grid.

## 扩建房间与家具

新增两张由 ImageGen 绘制的图集，使用和原插画相同的网格，原图集和房间顺序保持不变。

- [扩建房间](../web/art/cottage-annex.png) 为 2 × 2 图集，按行排列客厅、书房、庭院和音乐房。
- [扩建家具](../web/art/cottage-more.png) 为 4 × 4 透明图集，按行排列客厅、学习、庭院和乐器四组家具。存档按家具类型和实例编号记录，图集位置只用于绘制。

## 成长社区

社区地图沿用校园全景的草地，沿向右延伸的石板路每段布置七个地块。道路和地块共享同一组坐标，房屋、门牌与人物的位置由本机的街道顺序决定。地图使用 ImageGen 绘制的透明图集。

- [街景](../web/art/town-green.png) 包含最初的小屋、树木、花丛、喷泉、长椅和木料。
- [西区房屋](../web/art/town-west.png) 包含森林树屋至糖霜饼屋。
- [补充图集](../web/art/town-extra.png) 包含绿洲宫殿、雪山列车、萤火蘑菇屋和施工道具。
- [东区房屋](../web/art/town-east.png) 包含海角灯塔至画家工作室。外观预览仍使用原有的 village 系列图集和 [最初的小屋](../web/art/neighborhood.png)。

## 种植园

[种植园图集](../web/art/nursery.png) 由 ImageGen 绘制，透明背景，4 行 4 列。第一行是播种到花苞的四个阶段，第二、三行是八种花，最后一行是班级花园的四件装饰。鲜花图鉴和庭院里的可移动盆栽共用同一组插画。

## 主题家具

[主题家具图集](../web/art/themes.png) 使用 ImageGen 绘制。4 × 4 透明网格，每行四件，依次为森林、星空、海洋和樱花。家具类型编号为 theme-0 至 theme-15。

## 旅行主题住宅

新增极光冰屋、向日葵风车、江南小院、南瓜暖屋、云端气球、珊瑚潜艇。外观使用 village-journey.png，卧室背景使用 rooms-north、rooms-autumn、rooms-sky 三张上下排列的空房图。窗景、墙壁和地板属于建筑。床、灯柜、书桌、地毯、窗边盆栽与升级饰品分别绘制。

同学入住时可以选择主题，入住后可以从「查看心愿」更换。旧门牌 1–1200 的未分配房屋按原有规则解析，入住者以 home.plan 为准。友情达到 2、5、10 点依次挂上彩旗、暖灯和金星。更换主题不消耗友情。

在新主题卧室点「帮忙布置 → 配套 → 选择家具组合」，可以分别选择床、灯柜、书桌的外观，或用「整套推荐」。勾选搬回推荐位置时，这三件家具会从仓库或其他房间搬回来。保存前可取消，确认后可撤销。自定义旧房换到新主题，床放在同学仓库，避免遮挡已有家具。换回旧主题时暂时隐藏独立床。

set-north、set-autumn、set-sky 与背景顺序一致，透明图集每行按床、灯柜、书桌排列。样式使用家具实例的 skin 字段保存。测试见 tests/journey.cjs。

主题床有横摆与床头靠墙竖摆两种透视。后者使用 beds-front.png，方向保存在床的 upright 字段。基础款橡木床只提供横摆。

## 探索主题住宅

第三组街道包含星际火箭舱、熊猫竹舍、糖霜饼屋、绿洲宫殿、雪山列车和萤火蘑菇屋。外观使用 village-discovery.png，空房与配套家具使用 rooms- 和 set- 开头的 orbit、oasis、rail 图集，竖床使用 beds-discovery.png。原始 PNG 直接嵌入桌面程序。

每组六款预留 1200 个地块编号，新增一组时按顺序追加，保留旧地块、已入住的房型和已有街道顺序。小班或已排满的街道也可以在确认入住或「查看心愿」中选择全部主题。切换住宅时保留家具；选择「帮忙布置 → 配套 → 选择家具组合 → 整套推荐」后，可单独调整床、灯柜、书桌，再确认保存。

## 奇遇住宅和我的小屋

第四组是海角灯塔、恐龙谷、蜂蜜小屋、魔法书塔、彩虹城堡和寻宝帆船。外观在 village-wonder.png，房间和家具图集按顺序使用 coast、spell、sail，竖床在 beds-wonder.png。所有图集保留原始 PNG。

在「我的成长小屋」中点名字旁的「换房」，可在最初的小屋与 30 个主题之间选择。个人房型保存在 life.plan。成长小屋页标题、活动目录和成长社区入口共用外观预览图集。选房时左边预览外观，右边预览实际卧室。关闭窗口放弃预览。默认保留家具和位置，新床放进仓库。勾选配套选项后，只有床、灯柜、书桌会按主题重新搭配并移动。原有六款内景和最初的小屋自带固定床，隐藏独立床。其他 24 款可在卧室装修时换床的方向、单件混搭。

校园商城预览当前卧室。wall-art.png 是三列两行的透明挂画图集，顺序沿用旧贴纸编号。旧存档中已贴的画挂在卧室，其余放进仓库。

## 职业梦想住宅

在「我的成长小屋」中选择「换房」→「职业梦想」，点选房屋可查看职业介绍和内外景。勾选配套选项可以预览整套家具。切换分组只改变预览，确认换房才保存。

外观图集 village-career.png 和床图集 beds-career.png 按以下顺序排列。每两套共用一张空房图集和一张灯柜、书桌图集。

| 住宅 | 标识 | 内景 | 家具 |
| --- | --- | --- | --- |
| 化石研究所、动物医院 | paleo、petClinic | rooms-field.png | set-field.png |
| 消防站、星空天文台 | rescue、starLab | rooms-watch.png | set-watch.png |
| 甜品工坊、画家工作室 | patisserie、atelier | rooms-atelier.png | set-atelier.png |
