// 游戏内容数据。VOICE 汇总所有需要预先生成的语音（tools/voice-list.mjs 读取它）。
export const VOICE = {};
const zh = (k, t) => (VOICE[k] = [t, 'zh'], k);
const en = (k, t) => (VOICE[k] = [t, 'en'], k);

// ---------- 物件图片（assets/img/obj/<key>.webp）----------
export const SHEETS = {
  obj_animals1: 'duck rabbit cat dog fish bird horse cow sheep',
  obj_animals2: 'pig hen frog panda tiger monkey elephant lion butterfly',
  obj_animals3: 'turtle camel shark woodpecker goldfish squirrel snail octopus penguin',
  obj_food1: 'apple greenapple banana watermelon grapes pear strawberry orange peach',
  obj_food2: 'radish carrot cake bread egg milk rice mushroom corn',
  obj_things1: 'umbrella book schoolbag pencil ruler eraser ball kite hat',
  obj_things2: 'shoe cup lamp bed chair table door key scissors',
  obj_things3: 'paperclip nail block stone leaf rubberduck paper plane car',
  obj_things4: 'boat train bike kettle socket thunder snowman rainbow flower',
  obj_nature: 'sun moon star cloud raincloud tree grass mountain cactus',
  obj_body: 'eye nose ear mouth hand foot piano violin flute',
  obj_cycle1: 'xylophone trumpet drum bfegg caterpillar chrysalis seed sprout seedling',
  obj_cycle2: 'bloom frogeggs tadpole tadpolelegs hatching chick chest chestopen coin',
  deco1: 'tent telescope easel gramophone marshmallow lanternpost bookshelf flowerpot banner',
  deco2: 'tablet stall flame1 flame2 flame3 crown medal swing signpost',
  eggs: 'egg_c0 egg_c1 egg_c2 egg_r0 egg_r1 egg_r2 egg_g0 egg_g1 egg_g2',
  fun1: 'mole molehole shard rod bucket bowl trophy wand partyhat',
};
export const img = k => `assets/img/obj/${k}.webp`;

// 中文名（科学、艺术题和点读用）
export const NAME = {
  duck: '鸭子', rabbit: '兔子', cat: '小猫', dog: '小狗', fish: '小鱼', bird: '小鸟', horse: '马', cow: '奶牛', sheep: '绵羊',
  pig: '小猪', hen: '母鸡', frog: '青蛙', panda: '熊猫', tiger: '老虎', monkey: '猴子', elephant: '大象', lion: '狮子', butterfly: '蝴蝶',
  turtle: '乌龟', camel: '骆驼', shark: '鲨鱼', woodpecker: '啄木鸟', goldfish: '金鱼', squirrel: '松鼠', snail: '蜗牛', octopus: '章鱼', penguin: '企鹅',
  apple: '苹果', banana: '香蕉', watermelon: '西瓜', grapes: '葡萄', pear: '梨', strawberry: '草莓', orange: '橙子', peach: '桃子',
  carrot: '胡萝卜', cake: '蛋糕', bread: '面包', egg: '鸡蛋', milk: '牛奶', corn: '玉米', mushroom: '蘑菇',
  key: '铁钥匙', nail: '铁钉', paperclip: '回形针', scissors: '剪刀', block: '木块', ruler: '塑料尺', eraser: '橡皮', paper: '纸片',
  leaf: '树叶', stone: '石头', rubberduck: '橡皮鸭',
  piano: '钢琴', violin: '小提琴', flute: '笛子', xylophone: '木琴', trumpet: '小号', drum: '大鼓',
  eye: '眼睛', nose: '鼻子', ear: '耳朵', mouth: '嘴巴', hand: '小手', foot: '小脚',
};
for (const [k, v] of Object.entries(NAME)) zh('nm_' + k, v);

// ---------- 世界 ----------
export const REGIONS = [
  { id: 'forest', name: '萤火森林', bg: 'bg_forest', mons: ['slime', 'mushroom'], boss: 'boss_ent', tint: '#1d3a2a' },
  { id: 'ruins', name: '石桥遗迹', bg: 'bg_ruins', mons: ['pebble', 'vine'], boss: 'boss_golem', tint: '#2a3340' },
  { id: 'cave', name: '水晶矿洞', bg: 'bg_cave', mons: ['crab', 'ghost'], boss: 'boss_troll', tint: '#22264a' },
  { id: 'tower', name: '星光高塔', bg: 'bg_tower', mons: ['book', 'crow'], boss: 'boss_owl', tint: '#2d2347' },
  { id: 'castle', name: '暗影城堡', bg: 'bg_castle', mons: ['fox', 'armor'], boss: 'boss_dragon', tint: '#2e1a33' },
];
REGIONS.forEach((r, i) => zh('rg_' + r.id, r.name));
export const MONSTER_NAME = {
  slime: '史莱姆', mushroom: '蘑菇怪', pebble: '石头精', vine: '藤蔓蛇', crab: '水晶蟹', ghost: '矿灯幽灵', book: '书本怪', crow: '墨水乌鸦',
  fox: '影子狐', armor: '空盔甲', boss_ent: '古树精', boss_golem: '石像守卫', boss_troll: '水晶巨魔', boss_owl: '星象猫头鹰', boss_dragon: '暗影小龙',
};

// 英雄：subject 是出战加成科目；unlock = [区, 关]（从 0 计）
export const HEROES = [
  { id: 'knight', name: '小骑士', subject: null, unlock: null, ult: 'sword', color: '#ffd24a' },
  { id: 'mage', name: '声调法师', subject: 'py', unlock: [0, 2], ult: 'stars', color: '#b38bff' },
  { id: 'mech', name: '齿轮机甲', subject: 'math', unlock: [0, 5], ult: 'bolt', color: '#ffa23a' },
  { id: 'ranger', name: '风语游侠', subject: 'en', unlock: [1, 5], ult: 'wind', color: '#7ee07a' },
  { id: 'alchemist', name: '星叶药剂师', subject: 'sci', unlock: [2, 5], ult: 'bubble', color: '#6fe0d0' },
  { id: 'bard', name: '彩虹诗人', subject: 'art', unlock: [3, 5], ult: 'rainbow', color: '#ff7ab8' },
];
const HERO_SAY = {
  knight: ['我是小骑士，我们一起去冒险吧！', '出发！'],
  mage: ['我是声调法师，拼音的魔法交给我！', '一二三四声，变！'],
  mech: ['我是齿轮机甲，算数最快啦！', '齿轮转起来！'],
  ranger: ['我是风语游侠，我会说英语哦。', 'Let\'s go!'],
  alchemist: ['我是星叶药剂师，最喜欢做实验！', '看我的药水！'],
  bard: ['我是彩虹诗人，我们来画画唱歌吧！', '啦啦啦，彩虹来啦！'],
};
for (const h of HEROES) { zh('hero_hi_' + h.id, HERO_SAY[h.id][0]); zh('hero_go_' + h.id, HERO_SAY[h.id][1]); zh('hero_nm_' + h.id, h.name); }

export const PETS = [
  { id: 'flame', name: '小火苗', price: 30 }, { id: 'owl', name: '猫头鹰宝宝', price: 40 }, { id: 'fox', name: '小狐狸', price: 50 },
  { id: 'robodog', name: '机器狗', price: 60 }, { id: 'slime', name: '史莱姆宝宝', price: 40 }, { id: 'turtle', name: '小石龟', price: 50 },
];
PETS.forEach(p => zh('pet_' + p.id, p.name));
// 营地摆件：x,y 是在营地画面里的位置（百分比，脚底）；shop 为 true 可在小摊买
export const DECOR = [
  { id: 'tent', x: 18, y: 66, w: 16 }, { id: 'banner', x: 31, y: 60, w: 7 }, { id: 'lanternpost', x: 70, y: 62, w: 6 },
  { id: 'flowerpot', x: 41, y: 80, w: 6 }, { id: 'marshmallow', x: 59, y: 79, w: 9 }, { id: 'easel', x: 82, y: 70, w: 9 },
  { id: 'telescope', x: 88, y: 58, w: 9 }, { id: 'bookshelf', x: 8, y: 58, w: 9 }, { id: 'gramophone', x: 76, y: 82, w: 8, shop: 80 },
  { id: 'swing', x: 93, y: 74, w: 10, shop: 100 }, { id: 'signpost', x: 52, y: 62, w: 6 },
];

// ---------- 通用语音 ----------
export const PRAISE = ['太棒了！', '答对啦！', '真厉害！', '好聪明！', '完全正确！', '你真行！'].map((t, i) => zh('ok' + i, t));
export const TRYAGAIN = ['再想想哦。', '没关系，再试一次。', '差一点点，加油！'].map((t, i) => zh('no' + i, t));
zh('show_answer', '看，答案在这里，点一下它。');
zh('idle_hint', '点小喇叭，可以再听一遍哦。');
zh('locked', '先打赢前面这一关哦。');
zh('start', '欢迎来到星火营地！');
zh('go_adventure', '出发冒险！');
zh('practice', '选一个你想练的。');
zh('partner', '这里是伙伴们。');
zh('sub_py', '拼音'); zh('sub_math', '数学'); zh('sub_en', '英语'); zh('sub_sci', '科学'); zh('sub_art', '艺术');
zh('chest_tap', '用力点宝箱，把它敲开！');
zh('win', '胜利！');
zh('ult_ready', '能量满啦！快点大招！');
zh('boss_angry', '大怪物生气啦，加油！');
zh('next_mon', '又来一只！');
zh('new_hero', '新伙伴加入啦！');
zh('new_deco', '营地多了新东西！');
zh('rotate', '请把平板横过来玩哦。');
zh('daily_done', '今日小目标完成啦！');
zh('need_coins', '金币还不够哦，再去冒险吧。');
zh('bought', '买到啦！');
zh('round_done', '这一轮完成啦！');
zh('treasure', '前面有个宝箱机关！');
zh('pause', '休息一下。');
zh('demo_tap', '看小手，点一下就可以。');
zh('demo_slot', '点一下小方块，它会飞进格子里。');
zh('demo_pair', '先点一个，再点和它配对的。');
zh('demo_key', '点数字，再点出招。');
zh('demo_grid', '点格子涂上颜色，画好了点出招。');
zh('demo_seq', '看蘑菇怎么亮，照着顺序点一遍。');
zh('demo_spot', '在画里找一找，点一下。');
zh('goal_win', '今日小目标：打赢一关。');
zh('goal_py', '今日小目标：答对五道拼音题。');
zh('goal_any', '今日小目标：答对十道题。');

// 数字 0–100 的中文读法
const CN = '零一二三四五六七八九十';
export function cnNum(n) {
  if (n <= 10) return CN[n];
  if (n < 20) return '十' + CN[n - 10];
  if (n === 100) return '一百';
  const t = Math.floor(n / 10), o = n % 10;
  return CN[t] + '十' + (o ? CN[o] : '');
}
for (let n = 0; n <= 100; n++) zh('n' + n, cnNum(n));
zh('op_add', '加'); zh('op_sub', '减'); zh('op_eq', '等于'); zh('op_q', '等于几？'); zh('op_box', '问号');

// ---------- 拼音 ----------
// [词, 词拼音, 图, 目标字, 目标字带调拼音, 拆分(无调, - 分隔)]
export const PY_ITEMS = [
  ['鸭子', 'yā zi', 'duck', '鸭', 'yā', 'y-a'], ['兔子', 'tù zi', 'rabbit', '兔', 'tù', 't-u'],
  ['小猫', 'xiǎo māo', 'cat', '猫', 'māo', 'm-ao'], ['小狗', 'xiǎo gǒu', 'dog', '狗', 'gǒu', 'g-ou'],
  ['小鸟', 'xiǎo niǎo', 'bird', '鸟', 'niǎo', 'n-i-ao'], ['马', 'mǎ', 'horse', '马', 'mǎ', 'm-a'],
  ['牛', 'niú', 'cow', '牛', 'niú', 'n-iu'], ['羊', 'yáng', 'sheep', '羊', 'yáng', 'y-ang'],
  ['猪', 'zhū', 'pig', '猪', 'zhū', 'zh-u'], ['母鸡', 'mǔ jī', 'hen', '鸡', 'jī', 'j-i'],
  ['青蛙', 'qīng wā', 'frog', '蛙', 'wā', 'w-a'], ['熊猫', 'xióng māo', 'panda', '熊', 'xióng', 'x-i-ong'],
  ['老虎', 'lǎo hǔ', 'tiger', '虎', 'hǔ', 'h-u'], ['猴子', 'hóu zi', 'monkey', '猴', 'hóu', 'h-ou'],
  ['大象', 'dà xiàng', 'elephant', '象', 'xiàng', 'x-i-ang'], ['蝴蝶', 'hú dié', 'butterfly', '蝶', 'dié', 'd-ie'],
  ['乌龟', 'wū guī', 'turtle', '龟', 'guī', 'g-ui'], ['鲨鱼', 'shā yú', 'shark', '鲨', 'shā', 'sh-a'],
  ['金鱼', 'jīn yú', 'goldfish', '金', 'jīn', 'j-in'], ['松鼠', 'sōng shǔ', 'squirrel', '松', 'sōng', 's-ong'],
  ['苹果', 'píng guǒ', 'apple', '果', 'guǒ', 'g-u-o'], ['香蕉', 'xiāng jiāo', 'banana', '蕉', 'jiāo', 'j-i-ao'],
  ['西瓜', 'xī guā', 'watermelon', '瓜', 'guā', 'g-u-a'], ['梨', 'lí', 'pear', '梨', 'lí', 'l-i'],
  ['草莓', 'cǎo méi', 'strawberry', '莓', 'méi', 'm-ei'], ['桃子', 'táo zi', 'peach', '桃', 'táo', 't-ao'],
  ['面包', 'miàn bāo', 'bread', '包', 'bāo', 'b-ao'], ['蛋糕', 'dàn gāo', 'cake', '糕', 'gāo', 'g-ao'],
  ['雨伞', 'yǔ sǎn', 'umbrella', '伞', 'sǎn', 's-an'], ['书', 'shū', 'book', '书', 'shū', 'sh-u'],
  ['铅笔', 'qiān bǐ', 'pencil', '笔', 'bǐ', 'b-i'], ['皮球', 'pí qiú', 'ball', '球', 'qiú', 'q-iu'],
  ['帽子', 'mào zi', 'hat', '帽', 'mào', 'm-ao'], ['鞋子', 'xié zi', 'shoe', '鞋', 'xié', 'x-ie'],
  ['杯子', 'bēi zi', 'cup', '杯', 'bēi', 'b-ei'], ['台灯', 'tái dēng', 'lamp', '灯', 'dēng', 'd-eng'],
  ['小床', 'xiǎo chuáng', 'bed', '床', 'chuáng', 'ch-u-ang'], ['桌子', 'zhuō zi', 'table', '桌', 'zhuō', 'zh-u-o'],
  ['木门', 'mù mén', 'door', '门', 'mén', 'm-en'], ['剪刀', 'jiǎn dāo', 'scissors', '刀', 'dāo', 'd-ao'],
  ['飞机', 'fēi jī', 'plane', '飞', 'fēi', 'f-ei'], ['汽车', 'qì chē', 'car', '车', 'chē', 'ch-e'],
  ['火车', 'huǒ chē', 'train', '火', 'huǒ', 'h-u-o'], ['红花', 'hóng huā', 'flower', '花', 'huā', 'h-u-a'],
  ['太阳', 'tài yáng', 'sun', '太', 'tài', 't-ai'], ['大树', 'dà shù', 'tree', '树', 'shù', 'sh-u'],
  ['小草', 'xiǎo cǎo', 'grass', '草', 'cǎo', 'c-ao'], ['大山', 'dà shān', 'mountain', '山', 'shān', 'sh-an'],
  ['鼻子', 'bí zi', 'nose', '鼻', 'bí', 'b-i'], ['嘴巴', 'zuǐ ba', 'mouth', '嘴', 'zuǐ', 'z-ui'],
  ['小手', 'xiǎo shǒu', 'hand', '手', 'shǒu', 'sh-ou'], ['小脚', 'xiǎo jiǎo', 'foot', '脚', 'jiǎo', 'j-i-ao'],
  ['大鼓', 'dà gǔ', 'drum', '鼓', 'gǔ', 'g-u'], ['牛奶', 'niú nǎi', 'milk', '奶', 'nǎi', 'n-ai'],
  ['玉米', 'yù mǐ', 'corn', '米', 'mǐ', 'm-i'], ['小船', 'xiǎo chuán', 'boat', '船', 'chuán', 'ch-u-an'],
  ['蘑菇', 'mó gu', 'mushroom', '蘑', 'mó', 'm-o'], ['骆驼', 'luò tuo', 'camel', '骆', 'luò', 'l-u-o'],
  ['风筝', 'fēng zheng', 'kite', '风', 'fēng', 'f-eng'], ['彩虹', 'cǎi hóng', 'rainbow', '虹', 'hóng', 'h-ong'],
  ['蜗牛', 'wō niú', 'snail', '蜗', 'wō', 'w-o'], ['企鹅', 'qǐ é', 'penguin', '企', 'qǐ', 'q-i'],
  ['橙子', 'chéng zi', 'orange', '橙', 'chéng', 'ch-eng'], ['老鼠', '', '', '', '', ''],
].filter(r => r[1]).map(([w, py, im, t, tp, parts], i) => ({
  id: i, w, py, img: im, t, tp, parts: parts.split('-'),
  vWord: zh('pyw' + i, w), vChar: zh('pyc' + i, `${w}的${t}`),
}));
zh('py_ini', '它的声母是哪一个？');
zh('py_fin', '它的韵母是哪一个？');
zh('py_build', '用小方块，把它的拼音拼出来。');
zh('py_tone', '它是第几声？');
zh('py_match', '把图和拼音连起来。');
zh('py_pick', '哪一个拼音是对的？');
zh('tone1', '第一声'); zh('tone2', '第二声'); zh('tone3', '第三声'); zh('tone4', '第四声');

// ---------- 英语 ----------
export const EN_WORDS = {
  apple: 'apple', banana: 'banana', pear: 'pear', grapes: 'grapes', orange: 'orange', strawberry: 'strawberry', watermelon: 'watermelon',
  peach: 'peach', cake: 'cake', bread: 'bread', egg: 'egg', milk: 'milk', corn: 'corn', carrot: 'carrot',
  cat: 'cat', dog: 'dog', duck: 'duck', rabbit: 'rabbit', fish: 'fish', bird: 'bird', horse: 'horse', cow: 'cow', sheep: 'sheep',
  pig: 'pig', hen: 'hen', frog: 'frog', panda: 'panda', tiger: 'tiger', monkey: 'monkey', elephant: 'elephant', lion: 'lion',
  butterfly: 'butterfly', turtle: 'turtle', penguin: 'penguin',
  ball: 'ball', book: 'book', schoolbag: 'bag', pencil: 'pencil', hat: 'hat', shoe: 'shoe', cup: 'cup', bed: 'bed', chair: 'chair',
  table: 'table', door: 'door', kite: 'kite', umbrella: 'umbrella', car: 'car', plane: 'plane', boat: 'boat', train: 'train', bike: 'bike',
  sun: 'sun', moon: 'moon', star: 'star', tree: 'tree', flower: 'flower', cloud: 'cloud', leaf: 'leaf',
  eye: 'eye', nose: 'nose', ear: 'ear', mouth: 'mouth', hand: 'hand', foot: 'foot',
};
export const EN_ANIMALS = 'cat dog duck rabbit fish bird horse cow sheep pig hen frog panda tiger monkey elephant lion butterfly turtle penguin'.split(' ');
export const EN_FRUITS = 'apple banana pear grapes orange strawberry watermelon peach'.split(' ');
for (const [k, w] of Object.entries(EN_WORDS)) { en('ew_' + k, w + '.'); en('ef_' + k, `Find the ${w}.`); }
export const EN_COLORS = { red: '#e8453c', yellow: '#ffd23a', blue: '#3c7ae8', green: '#46b84a', orange: '#ff8c2a', purple: '#9a4ad8', pink: '#ff8ec0', brown: '#8a5a2b' };
for (const c of Object.keys(EN_COLORS)) en('ec_' + c, `Find the ${c} balloon.`);
en('ec_apple_red', 'Find the red apple.'); en('ec_apple_green', 'Find the green apple.');
export const EN_GIVE_FOOD = ['banana', 'apple', 'carrot', 'cake', 'corn', 'milk'];
export const EN_GIVE_ANIMAL = ['monkey', 'rabbit', 'cat', 'dog', 'panda', 'elephant'];
for (const f of EN_GIVE_FOOD) for (const a of EN_GIVE_ANIMAL) en(`eg_${f}_${a}`, `Give the ${EN_WORDS[f]} to the ${a}.`);
export const EN_COUNT = { star: ['stars', 'star'], apple: ['apples', 'apple'], duck: ['ducks', 'duck'], ball: ['balls', 'ball'] };
const EN_NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
for (const [k, [pl]] of Object.entries(EN_COUNT)) {
  en(`eq_${k}`, `How many ${pl}?`);
  for (let n = 3; n <= 9; n++) en(`ea_${k}_${n}`, `${EN_NUM[n][0].toUpperCase() + EN_NUM[n].slice(1)} ${pl}!`);
}
export const EN_PHONICS = { m: ['moon', 'monkey'], s: ['sun', 'star'], f: ['fish', 'flower'], l: ['lion', 'leaf'], h: ['hat', 'horse'], b: ['ball', 'banana'], t: ['tiger', 'table'] };
for (const ws of Object.values(EN_PHONICS)) for (const w of ws) en('ep_' + w, `${w}... ${w}.`);
zh('en_find', '听一听，点出你听到的东西。');
zh('en_letter', '听一听，这个英文单词是哪个字母开头的？');
zh('en_give', '听一听，把吃的送给对的小动物。');
zh('en_count', '数一数，选出数字。');
zh('en_box', '它应该放进哪个箱子？');
zh('en_box_animal', '动物箱'); zh('en_box_fruit', '水果篮');

// ---------- 科学 ----------
export const SCI_HOME = [
  ['camel', 'desert'], ['cactus', 'desert'], ['shark', 'ocean'], ['octopus', 'ocean'], ['woodpecker', 'forest'],
  ['squirrel', 'forest'], ['tadpole', 'pond'], ['frog', 'pond'], ['penguin', 'ice'],
].filter(([, h]) => h !== 'ice');
export const HABITATS = { forest: '森林', ocean: '大海', desert: '沙漠', pond: '池塘' };
for (const [k, v] of Object.entries(HABITATS)) zh('hab_' + k, v);
for (const [a] of SCI_HOME) zh('home_' + a, `${a === 'cactus' ? '仙人掌' : a === 'tadpole' ? '小蝌蚪' : NAME[a]}住在哪里？`);
export const SCI_FLOAT = [['key', 1, '这是一把铁钥匙'], ['stone', 1, '这是一块石头'], ['nail', 1, '这是一颗铁钉'],
  ['block', 0, '这是一块木头积木'], ['leaf', 0, '这是一片树叶'], ['rubberduck', 0, '这是一只空心的橡皮鸭'], ['apple', 0, '这是一个苹果']];
SCI_FLOAT.forEach(([k, , t]) => zh('fl_' + k, t + '，放进水里，会沉下去，还是浮起来？'));
zh('sink', '沉下去'); zh('float', '浮起来');
zh('fl_why1', '它沉下去了。'); zh('fl_why0', '它浮起来了。');
export const SCI_MAG_IRON = ['nail', 'paperclip', 'key', 'scissors'];
export const SCI_MAG_NOT = ['block', 'ruler', 'eraser', 'paper', 'leaf', 'rubberduck'];
zh('mag_q', '哪一个会被磁铁吸住？');
zh('mag_why', '对啦，磁铁能吸住铁做的东西。');
export const SCI_CYCLES = {
  butterfly: { q: '蝴蝶是怎么长大的？按顺序排一排。', steps: ['bfegg', 'caterpillar', 'chrysalis', 'butterfly'] },
  plant: { q: '小花是怎么长大的？按顺序排一排。', steps: ['seed', 'sprout', 'seedling', 'bloom'] },
  frog: { q: '青蛙是怎么长大的？按顺序排一排。', steps: ['frogeggs', 'tadpole', 'tadpolelegs', 'frog'] },
  chicken: { q: '小鸡是怎么长大的？按顺序排一排。', steps: ['egg', 'hatching', 'chick', 'hen'] },
};
for (const [k, c] of Object.entries(SCI_CYCLES)) zh('cy_' + k, c.q);
// 找不合理：bg 场景 + 正常物件 + 一个不合理物件（坐标为百分比）
export const SCI_ODD = [
  { bg: 'scene_meadow', ok: [['bird', 52, 30, 10], ['rabbit', 20, 82, 12], ['flower', 78, 86, 9]], odd: ['watermelon', 45, 46, 13], why: '西瓜长在地上的藤蔓上，不长在大树上。' },
  { bg: 'scene_sky', ok: [['bird', 25, 25, 10], ['cloud', 70, 18, 16], ['sheep', 70, 80, 13]], odd: ['goldfish', 48, 32, 12], why: '小鱼生活在水里，不会在天上飞。' },
  { bg: 'scene_beach', ok: [['umbrella', 25, 72, 15], ['ball', 58, 85, 9], ['boat', 82, 50, 12]], odd: ['snowman', 45, 70, 14], why: '夏天的沙滩很热，不会有雪人。' },
  { bg: 'scene_meadow', ok: [['bird', 60, 25, 10], ['flower', 25, 86, 9], ['butterfly', 75, 60, 9]], odd: ['penguin', 40, 78, 12], why: '企鹅生活在冰天雪地里，不住在草地上。' },
  { bg: 'hab_ocean', ok: [['shark', 30, 70, 18], ['octopus', 70, 80, 13], ['boat', 55, 25, 15]], odd: ['elephant', 45, 70, 15], why: '大象生活在陆地上，不住在大海里。' },
];
SCI_ODD.forEach((o, i) => { zh('odd_why' + i, o.why); });
zh('odd_q', '这幅画里，有一个地方不对劲，把它找出来！');
export const SCI_SENSE = [
  { q: '不尝一口，怎么分辨白醋和白开水？', ans: 'nose', opts: ['eye', 'nose', 'ear', 'hand'], why: '用鼻子在杯口轻轻扇一扇来闻，醋是酸酸的味道。', pic: 'cup' },
  { q: '听小鸟唱歌，用哪里？', ans: 'ear', opts: ['eye', 'nose', 'ear', 'mouth'] },
  { q: '看天上的彩虹，用哪里？', ans: 'eye', opts: ['eye', 'ear', 'hand', 'foot'] },
  { q: '摸一摸小猫的毛软不软，用哪里？', ans: 'hand', opts: ['hand', 'ear', 'nose', 'eye'] },
  { q: '尝一尝苹果甜不甜，用哪里？', ans: 'mouth', opts: ['mouth', 'ear', 'eye', 'foot'] },
];
SCI_SENSE.forEach((s, i) => { zh('sen_q' + i, s.q); if (s.why) zh('sen_why' + i, s.why); });
export const SCI_SAFE = [
  { item: 'kettle', q: '烧水壶在冒热气，可以用手去摸吗？', ans: 0, why: '不可以，会烫伤小手。' },
  { item: 'socket', q: '可以把手指伸进插座里吗？', ans: 0, why: '不可以，会触电，很危险。' },
  { item: 'thunder', q: '打雷的时候，可以躲到大树下面吗？', ans: 0, why: '不可以，打雷时大树下面很危险，要躲进屋子里。' },
  { item: 'scissors', q: '可以拿着剪刀跑来跑去吗？', ans: 0, why: '不可以，会扎到自己和别人。' },
  { item: 'umbrella', q: '下雨天出门，可以带上雨伞吗？', ans: 1, why: '可以，打伞不会被淋湿。' },
];
SCI_SAFE.forEach((s, i) => { zh('safe_q' + i, s.q); zh('safe_why' + i, s.why); });
zh('yes', '可以'); zh('no', '不可以');

// ---------- 艺术 ----------
export const PAINT = { red: '#e23b30', yellow: '#ffd21f', blue: '#2a63d6', white: '#ffffff', black: '#222222' };
export const PAINT_NAME = { red: '红色', yellow: '黄色', blue: '蓝色', white: '白色', black: '黑色' };
// 颜料混色表（两两）
export const MIX = {
  'red+yellow': ['orange', '#ff8a1f', '橙色'], 'blue+yellow': ['green', '#3fae3a', '绿色'], 'blue+red': ['purple', '#8a3fc0', '紫色'],
  'red+white': ['pink', '#ff9fbf', '粉色'], 'blue+white': ['skyblue', '#8fc4ff', '浅蓝色'], 'black+white': ['gray', '#9a9a9a', '灰色'],
  'black+red': ['darkred', '#7a1a14', '深红色'], 'black+blue': ['navy', '#1c2a5c', '深蓝色'], 'black+yellow': ['olive', '#6d6a1c', '橄榄绿'],
  'white+yellow': ['cream', '#fff0a0', '浅黄色'],
};
for (const [, [k, , nm]] of Object.entries(MIX)) zh('mix_' + k, `调出${nm}！`);
for (const [k, v] of Object.entries(PAINT_NAME)) zh('paint_' + k, v);
zh('mix_q', '魔法锅需要这种颜色的药水，选两瓶颜料倒进去！');
export const MIX_TARGETS = ['orange', 'green', 'purple', 'pink', 'skyblue', 'gray'];
// 对称图案（左半边 4 列 × 5 行，1=主色 2=副色），右半边要镜像
export const SYM = [
  { name: 'butterfly', c: ['#ff8a1f', '#3c2a5c'], g: ['1100', '1210', '0021', '1210', '1100'] },
  { name: 'heart', c: ['#e8453c'], g: ['0110', '1111', '0111', '0011', '0001'] },
  { name: 'house', c: ['#c0582a', '#ffd23a'], g: ['0001', '0011', '0111', '0122', '0122'] },
  { name: 'rocket', c: ['#6a7ab8', '#e8453c'], g: ['0001', '0011', '0012', '0011', '0201'] },
  { name: 'tree', c: ['#46b84a', '#8a5a2b'], g: ['0001', '0011', '0111', '0011', '0002'] },
  { name: 'face', c: ['#ffd23a', '#3c2a5c'], g: ['0111', '1211', '1111', '1121', '0111'] },
];
zh('sym_q', '把右边涂好，让两边一模一样！');
export const INSTR = ['piano', 'violin', 'flute', 'xylophone', 'trumpet', 'drum'];
zh('inst_q', '听，这是什么乐器的声音？');
zh('pitch_q', '听两个声音，哪一个更高？');
zh('pitch_1', '第一个'); zh('pitch_2', '第二个');
zh('rhythm_q', '看蘑菇怎么亮，照着顺序点一遍！');
zh('warm_q', '哪一组颜色，看起来暖洋洋的？');
zh('cool_q', '哪一组颜色，看起来凉凉的？');
export const LINES = [
  { item: 'thunder', ans: 'zigzag', q: '闪电像哪一种线？' },
  { item: 'snail', ans: 'spiral', q: '蜗牛的壳像哪一种线？' },
  { item: 'rainbow', ans: 'arc', q: '彩虹像哪一种线？' },
  { item: 'mountain', ans: 'zigzag', q: '一座座大山连起来，像哪一种线？' },
];
LINES.forEach((l, i) => zh('line_q' + i, l.q));

// ---------- 数学 ----------
zh('m_calc', '算一算，等于几？');
zh('m_box', '方框里应该填几？');
zh('m_pattern', '找规律，下一个是什么？');
zh('m_npattern', '找规律，问号是几？');
zh('m_trade', '看看换东西的规则，算一算。');
zh('m_cubes', '数一数，一共有几块方块？藏在下面的也要算哦。');
zh('m_clock', '现在是几点？');
zh('m_clockpick', '哪一个钟表是这个时间？');
zh('m_clocklater', '再过一个小时，是几点？');
zh('m_queue', '数一数，想一想。');
zh('m_hint_frame', '看小圆点，数一数。');
for (let h = 1; h <= 12; h++) { zh(`clk${h}_0`, `${cnNum(h)}点整`); zh(`clk${h}_30`, `${cnNum(h)}点半`); }
for (let a = 2; a <= 9; a++) for (let b = 2; b <= 9; b++) zh(`q_${a}_${b}`, `小兔子自己从左边数排第${cnNum(a)}，从右边数排第${cnNum(b)}，这一排一共有几只小动物？`);
for (let n = 5; n <= 10; n++) for (let a = 2; a < n; a++) zh(`qr_${n}_${a}`, `一排有${cnNum(n)}只小动物，小兔子从左边数排第${cnNum(a)}，从右边数排第几？`);

for (let n = 1; n <= 6; n++) zh('lv' + n, `第${cnNum(n)}关`);
zh('boss_lv', '这一关有守关大怪！');
for (const h of HEROES) if (h.unlock) zh('unlock_' + h.id, `打赢${REGIONS[h.unlock[0]].name}的第${cnNum(h.unlock[1] + 1)}关，${h.name}就会来当伙伴。`);
zh('final_win', '你打败了暗影小龙，整个世界都亮起来啦！你是真正的大英雄！');
zh('badge', '这是学习徽章，答对的题越多，徽章越亮。');
zh('pet_pick', '选一只小宠物，陪你去冒险。');
zh('again', '再来一轮！');

// ---------- 小游戏 ----------
zh('mini_fish', '拼音钓鱼！听一听，把背着对的字母的小鱼钓上来。');
zh('mini_mole', '数学打地鼠！算一算，敲举着答案的地鼠。');
zh('mini_balloon', '英语射气球！听一听，点中对的气球。');
zh('mini_run', '星光跑酷！一边跑，一边点对的牌子跳过去。');
zh('m_mole', '敲一敲举着答案的地鼠！');
zh('mini_lv', '这一关是小游戏关！');

// ---------- 宠物蛋、故事、惊喜 ----------
zh('egg_get', '得到一个宠物蛋！它会在营地的窝里，答对题就能给它加热。');
zh('egg_warm', '蛋宝宝还要再暖一暖，多答对几道题吧！');
zh('egg_ready', '蛋宝宝要出来啦！快回营地看看！');
zh('egg_tap', '用力点，帮它破壳！');
zh('nest_empty', '这是宠物窝，打赢关卡有机会得到宠物蛋哦。');
zh('hatch', '孵出来啦！');
zh('shiny', '哇，是闪闪发光的宠物！');
zh('pet_grow', '宠物长大啦！');
zh('feed', '好吃！谢谢你！');
zh('story1', '很久很久以前，星火营地的篝火又大又亮，照着整片森林。');
zh('story2', '一天晚上，暗影小龙飞来，偷走了星火，把它摔成了五块碎片，藏到了五个地方！');
zh('story3', '勇敢的小英雄，答对题目、打败怪物，就能把星火碎片一块一块找回来！出发吧！');
zh('shard_get', '找回了一块星火碎片！营地的篝火更亮了！');
zh('chest_gold', '哇，是金宝箱！');
zh('chest_silver', '是银宝箱！');
zh('gift', '今天的惊喜礼物！');
const RG_INTRO = ['萤火森林里藏着第一块星火碎片，打败古树精就能拿回来！', '石桥遗迹里藏着第二块星火碎片，石像守卫在看守它！', '水晶矿洞亮晶晶，第三块星火碎片在水晶巨魔手里！', '星光高塔上，星象猫头鹰守着第四块星火碎片！', '最后一块星火碎片在暗影城堡，暗影小龙就在里面！'];
RG_INTRO.forEach((t, i) => zh('rgi_' + i, t));
zh('ult_tap', '快点三下，把大招变大！');
zh('combo', '连击！');
zh('special', '拿手好戏！');
zh('roast_more', '再烤一会儿！按住不要放。');
zh('roast_ok', '烤好啦，金黄金黄的，真香！');
zh('roast_burnt', '哎呀，烤焦啦！黑乎乎的，哈哈！');
zh('heroes_go', '小英雄们，出发！');
zh('clear0', '过关啦！'); zh('clear1', '赢啦，真厉害！'); zh('clear2', '过关成功！');
zh('boss_clear', '守关大怪被打败啦！');
REGIONS.forEach((r, i) => zh('go_r' + i, `前往${r.name}！`));
