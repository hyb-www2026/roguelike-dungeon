// ===== 颜色 =====
var INK = '#1e1812', PAPER = '#e6d8b8', PAPER_D = '#cdbb95', PAPER_L = '#f1e7cd', BLOOD = '#8a2b1f', MOSS = '#5a6b3a', GOLDC = '#b08a3e';

// ===== 武器基底（形态） =====
var FORMS = {
  ranged: { id: 'ranged', name: '远程弹道', icon: '弹', verb: 'ranged', desc: '自动瞄准最近敌人发射弹道，稳定输出。', dmg: 15, interval: 0.34, projSpeed: 660, projLife: 1.05, projR: 7, pierce: 0 },
  melee: { id: 'melee', name: '近战剑气', icon: '斩', verb: 'melee', desc: '挥出扇形剑气，横扫前方所有敌人。', dmg: 24, interval: 0.46, arc: 1.9, range: 120 },
  orbit: { id: 'orbit', name: '环绕飞刃', icon: '环', verb: 'orbit', desc: '飞刃环绕自身旋转，持续切割靠近的敌人。', dmg: 18, interval: 0.3, radius: 64, blades: 2 },
  charge: { id: 'charge', name: '蓄力重炮', icon: '蓄', verb: 'charge', desc: '按住蓄力、松开发射重弹，蓄满时爆炸。', dmg: 34, interval: 0.75, projSpeed: 520, projR: 10 }
};
var FORM_ORDER = ['ranged', 'melee', 'orbit', 'charge'];

// ===== 模块（可编程攻击链） =====
// slot: 'form' 形态槽（改写攻击动词） | 'mod' 改造槽（1-3 槽，按顺序结算）
var MODULES = [
  { id: 'form_laser', name: '激光', kind: 'module', slot: 'form', rarity: 'prism', icon: '激', verb: 'beam', desc: '攻击改为持续激光：贯穿直线上的所有敌人。', cost: '单发伤害较低' },
  { id: 'form_dash', name: '突进', kind: 'module', slot: 'form', rarity: 'gold', icon: '突', verb: 'dash', desc: '攻击改为突进斩：冲向目标并斩击路径上的敌人。', cost: '冲进怪堆有风险' },
  { id: 'form_charge', name: '蓄力', kind: 'module', slot: 'form', rarity: 'gold', icon: '蓄', verb: 'charge', desc: '攻击改为蓄力重炮：按住蓄力，松开发射爆裂重弹。', cost: '蓄力时移速降低' },
  { id: 'form_orbit', name: '环绕', kind: 'module', slot: 'form', rarity: 'gold', icon: '环', verb: 'orbit', desc: '攻击改为环绕飞刃：飞刃绕身旋转切割。', cost: '需要贴近敌人' },

  { id: 'mod_split', name: '分裂', kind: 'module', slot: 'mod', role: 'shape', rarity: 'gold', icon: '分', desc: '多道：远程/蓄力多射 2 发，近战多斩 2 道，环绕多 2 把飞刃，激光多 2 束。', cost: '每道伤害降至 55%' },
  { id: 'mod_wide', name: '加宽', kind: 'module', slot: 'mod', role: 'shape', rarity: 'silver', icon: '宽', desc: '弹体 / 剑气 / 光束 / 环绕范围 +35%。', cost: '伤害 -8%' },
  { id: 'mod_pierce', name: '穿透', kind: 'module', slot: 'mod', role: 'shape', rarity: 'silver', icon: '穿', desc: '穿透 +2；近战范围 +22%；光束长度 +18%。', cost: '' },
  { id: 'mod_homing', name: '追踪', kind: 'module', slot: 'mod', role: 'shape', rarity: 'silver', icon: '追', desc: '弹道自动追踪附近的敌人。', cost: '弹速 -10%' },

  { id: 'mod_gather', name: '聚拢', kind: 'module', slot: 'mod', role: 'maker', rarity: 'gold', icon: '聚', desc: '命中标记敌人 2.6 秒：被标记的敌人互相靠拢并减速 20%（最多 4 个）。', cost: '本身不增伤' },
  { id: 'mod_weak', name: '破绽', kind: 'module', slot: 'mod', role: 'maker', rarity: 'gold', icon: '破', desc: '命中标记敌人 3 秒：受到的伤害 +25%。', cost: '' },
  { id: 'mod_brand', name: '烙印', kind: 'module', slot: 'mod', role: 'maker', rarity: 'silver', icon: '烙', desc: '命中标记敌人 4 秒：作为雷链的导体。', cost: '' },

  { id: 'mod_ricochet', name: '弹射', kind: 'module', slot: 'mod', role: 'consumer', rarity: 'gold', icon: '弹', desc: '命中后弹向附近敌人（1 次，55% 伤害）。若目标带【聚拢】则消耗标记：磁暴（射程 520，连弹 3 次，75%）。', cost: '' },
  { id: 'mod_fuse', name: '引信', kind: 'module', slot: 'mod', role: 'consumer', rarity: 'gold', icon: '引', desc: '命中带【破绽】的敌人时消耗标记并引爆（范围 72，90% 伤害+6）。若同时带【聚拢】→ 天灾。', cost: '' },
  { id: 'mod_thunder', name: '雷链', kind: 'module', slot: 'mod', role: 'consumer', rarity: 'silver', icon: '雷', desc: '命中带【烙印】的敌人时消耗标记，向附近 3 个敌人弹射雷电（60% 伤害）。', cost: '' },
  { id: 'mod_ember', name: '余烬', kind: 'module', slot: 'mod', role: 'consumer', rarity: 'silver', icon: '烬', desc: '命中后 0.28 秒在目标处小爆炸（范围 46，50% 伤害）。', cost: '' },

  { id: 'elem_fire', name: '元素·火', kind: 'module', slot: 'mod', role: 'elem', rarity: 'silver', icon: '火', desc: '命中附加灼烧（3 秒持续伤害）；遇冰触发融化。', cost: '' },
  { id: 'elem_ice', name: '元素·冰', kind: 'module', slot: 'mod', role: 'elem', rarity: 'silver', icon: '冰', desc: '命中减速 30% 2.5 秒，叠 3 层冻结 1 秒；遇火融化、遇电超导。', cost: '' },
  { id: 'elem_volt', name: '元素·电', kind: 'module', slot: 'mod', role: 'elem', rarity: 'silver', icon: '电', desc: '命中 35% 概率电击 2 个附近敌人（40% 伤害）；遇冰超导、遇火过载。', cost: '' }
];
var MOD_BY_ID = {};
MODULES.forEach(function (m) { MOD_BY_ID[m.id] = m; });

// ===== 配方（按顺序出现在改造槽中即成型） =====
var RECIPES = [
  { id: 'magstorm', name: '磁暴', mods: ['mod_gather', 'mod_ricochet'], desc: '聚拢 + 弹射：弹射消耗聚拢标记，射程翻倍并连弹 3 次' },
  { id: 'plague', name: '瘟疫引信', mods: ['mod_weak', 'mod_fuse'], desc: '破绽 + 引信：引爆并传染破绽' },
  { id: 'chain', name: '连锁', mods: ['mod_brand', 'mod_thunder'], desc: '烙印 + 雷链：雷链跳 5 个目标' },
  { id: 'storm', name: '弹幕风暴', mods: ['mod_split', 'mod_ricochet'], desc: '分裂 + 弹射：分裂出的每一道都能弹射，弹射次数 +1' },
  { id: 'disaster', name: '天灾', mods: ['mod_gather', 'mod_weak', 'mod_fuse'], desc: '聚拢 + 破绽 + 引信：引爆范围与伤害大幅提升' }
];

// ===== 奇物 =====
var CURIOS = [
  { id: 'curio_card', name: '校园卡', kind: 'curio', rarity: 'silver', icon: '卡', desc: '拾取范围 +90，金币获取 +20%。' },
  { id: 'curio_milktea', name: '奶茶', kind: 'curio', rarity: 'silver', icon: '奶', desc: '最大生命 +30，每秒回复 1 点生命。' },
  { id: 'curio_headphone', name: '四六级耳机', kind: 'curio', rarity: 'silver', icon: '耳', desc: '弹体速度 +20%，弹射距离 +30%。' },
  { id: 'curio_seat', name: '占座神器', kind: 'curio', rarity: 'silver', icon: '座', desc: '环绕半径 +30%，环绕伤害 +15%。' },
  { id: 'curio_coupon', name: '外卖券', kind: 'curio', rarity: 'silver', icon: '券', desc: '商店价格 -25%。' },
  { id: 'curio_key', name: '宿舍钥匙', kind: 'curio', rarity: 'silver', icon: '钥', desc: '每波开始获得 1 层护盾（抵挡一次伤害）。' },
  { id: 'curio_math', name: '高数课本', kind: 'curio', rarity: 'silver', icon: '数', desc: '爆炸范围 +35%，爆炸伤害 +20%。' },
  { id: 'curio_idcard', name: '学生证', kind: 'curio', rarity: 'silver', icon: '证', desc: '暴击率 +12%。' }
];

// ===== 普通强化（可叠加） =====
var STAT_CARDS = [
  { id: 'st_dmg', name: '论文威力', kind: 'stat', rarity: 'silver', icon: '攻', desc: '伤害 +15%（可叠加）。' },
  { id: 'st_rate', name: '手速', kind: 'stat', rarity: 'silver', icon: '速', desc: '攻击速度 +12%（可叠加）。' },
  { id: 'st_speed', name: '赶课冲刺', kind: 'stat', rarity: 'silver', icon: '跑', desc: '移动速度 +8%（可叠加）。' },
  { id: 'st_crit', name: '押题命中', kind: 'stat', rarity: 'silver', icon: '准', desc: '暴击率 +8%（可叠加）。' },
  { id: 'st_leech', name: '奶茶续命', kind: 'stat', rarity: 'silver', icon: '奶', desc: '命中回复相当于伤害 2% 的生命（可叠加）。' },
  { id: 'st_hp', name: '加强锻炼', kind: 'stat', rarity: 'silver', icon: '体', desc: '最大生命 +20，并回复 20（可叠加）。' },
  { id: 'st_pickup', name: '眼疾手快', kind: 'stat', rarity: 'silver', icon: '拾', desc: '拾取范围 +45（可叠加）。' },
  { id: 'st_gold', name: '精打细算', kind: 'stat', rarity: 'silver', icon: '财', desc: '金币获取 +25%（可叠加）。' }
];

// ===== 校规（带代价） =====
var LAWS = [
  { id: 'law_zaoba', name: '《早八条例》', kind: 'law', rarity: 'gold', icon: '早', desc: '敌人移动速度 +15%，金币获取 +35%。' },
  { id: 'law_xideng', name: '《熄灯条例》', kind: 'law', rarity: 'gold', icon: '灯', desc: '攻击速度 +20%，最大生命 -15。' },
  { id: 'law_dianming', name: '《点名条例》', kind: 'law', rarity: 'gold', icon: '名', desc: '敌人数量 +20%，金币获取 +25%。' },
  { id: 'law_tice', name: '《体测条例》', kind: 'law', rarity: 'gold', icon: '测', desc: '移动速度 +15%，受到伤害 +10%。' },
  { id: 'law_kaoshi', name: '《考试条例》', kind: 'law', rarity: 'gold', icon: '考', desc: '暴击率 +15%，敌人生命 +15%。' },
  { id: 'law_chaqin', name: '《查寝条例》', kind: 'law', rarity: 'gold', icon: '寝', desc: '每波开始回复 12% 生命，敌人数量 +10%。' }
];

// ===== 梗卡（特殊效果） =====
var MEMES = [
  { id: 'meme_60', name: '60分万岁', kind: 'meme', rarity: 'silver', icon: '60', desc: '生命低于 35% 时，伤害 +45%。' },
  { id: 'meme_tongxiao', name: '通宵', kind: 'meme', rarity: 'silver', icon: '夜', desc: '攻击速度 +30%，最大生命 -20。' },
  { id: 'meme_naicha', name: '奶茶续命', kind: 'meme', rarity: 'silver', icon: '茶', desc: '每次击杀回复 1 点生命。' },
  { id: 'meme_qiangke', name: '抢课', kind: 'meme', rarity: 'silver', icon: '抢', desc: '商店刷新免费。' },
  { id: 'meme_baofo', name: '考前抱佛脚', kind: 'meme', rarity: 'silver', icon: '佛', desc: '每波最后 6 秒伤害 +60%。' },
  { id: 'meme_tuike', name: '退课', kind: 'meme', rarity: 'silver', icon: '退', desc: '立即获得 45 金币（一次性）。' }
];

var CARD_BY_ID = {};
function regCards(list) { list.forEach(function (c) { CARD_BY_ID[c.id] = c; }); }
regCards(MODULES); regCards(CURIOS); regCards(STAT_CARDS); regCards(LAWS); regCards(MEMES);

// ===== 敌人 =====
var ENEMY_TYPES = {
  zaoba: { name: '早八怪', hp: 22, speed: 98, r: 13, dmg: 7, kind: 'chase', color: '#7a5a3a' },
  zuoye: { name: '作业怪', hp: 62, speed: 46, r: 19, dmg: 11, kind: 'chase', color: '#8a8a8a' },
  xiaozu: { name: '小组作业怪', hp: 34, speed: 72, r: 15, dmg: 8, kind: 'splitter', color: '#a08a5a' },
  xiaozu_small: { name: '小组作业怪', hp: 14, speed: 102, r: 10, dmg: 5, kind: 'chase', color: '#a08a5a' },
  tice: { name: '体测怪', hp: 42, speed: 58, r: 15, dmg: 11, kind: 'charger', color: '#5a7a5a' },
  waimei: { name: '外卖贼', hp: 18, speed: 128, r: 11, dmg: 4, kind: 'thief', color: '#9a6a3a' },
  siliu: { name: '四六级怪', hp: 26, speed: 52, r: 13, dmg: 6, kind: 'shooter', color: '#5a6a8a' },
  dianming: { name: '点名怪', hp: 34, speed: 64, r: 15, dmg: 8, kind: 'caller', color: '#7a5a6a' },
  chajin: { name: '查寝怪', hp: 44, speed: 82, r: 16, dmg: 10, kind: 'teleporter', color: '#4a5a5a' },
  boss: { name: '期末大魔王', hp: 720, speed: 38, r: 36, dmg: 14, kind: 'boss', color: '#3a2a2a' }
};

// ===== 周次 / 课表 =====
var WEEKS = [
  { name: '第 1 周', duration: 22, cap: 8, interval: 0.95, pool: [['zaoba', 3], ['zuoye', 1]], tips: ['早八怪跑得快，别站着不动', '作业怪血厚，先清小怪'] },
  { name: '第 2 周', duration: 24, cap: 10, interval: 0.9, pool: [['zaoba', 3], ['xiaozu', 2], ['zuoye', 1]], tips: ['小组作业怪死了会分裂——弹射/分裂能一起清', '别让它们围住你'] },
  { name: '第 3 周', duration: 26, cap: 11, interval: 0.88, pool: [['siliu', 2], ['tice', 2], ['zaoba', 2]], tips: ['四六级怪会远程射击，绕圈走位', '体测怪冲锋前有虚线预警'] },
  { name: '第 4 周', duration: 26, cap: 12, interval: 0.85, pool: [['waimei', 2], ['dianming', 2], ['zaoba', 2], ['zuoye', 1]], tips: ['外卖贼会偷金币，优先击杀', '点名怪会在地板放点名圈，别站圈里'] },
  { name: '第 5 周', duration: 28, cap: 13, interval: 0.82, pool: [['chajin', 2], ['xiaozu', 2], ['siliu', 1], ['zaoba', 1]], tips: ['查寝怪会闪现到你身边', '分裂怪越多，弹射越爽'] },
  { name: '第 6 周', duration: 28, cap: 14, interval: 0.8, pool: [['tice', 2], ['siliu', 2], ['zaoba', 2], ['zuoye', 1]], tips: ['体测怪+四六级怪混合，注意走位', '聚拢+弹射（磁暴）能一次清一片'] },
  { name: '第 7 周', duration: 30, cap: 15, interval: 0.78, pool: [['dianming', 2], ['chajin', 2], ['waimei', 1], ['xiaozu', 1], ['zaoba', 1]], tips: ['点名+查寝+外卖贼，场面很乱', '破绽+引信（瘟疫引信）适合清群'] },
  { name: '第 8 周', duration: 32, cap: 17, interval: 0.75, pool: [['zaoba', 2], ['zuoye', 2], ['xiaozu', 2], ['tice', 1], ['siliu', 1], ['chajin', 1]], tips: ['期末前最后一周，全员混战', '打开编程台，把顺序调对'] },
  { name: '期末周', boss: true, duration: 999, cap: 12, interval: 1.4, pool: [['zaoba', 1], ['xiaozu', 1]], tips: ['期末大魔王：会召唤早八怪、弹幕环、冲锋', '击败它就能顺利毕业！'] }
];
var STARTER_MODS = ['mod_gather', 'mod_weak', 'mod_ricochet', 'mod_split', 'mod_ember'];
