import type { RugbySection } from './types';

export const rugbySections: RugbySection[] = [
  {
    id: 'what-is-rugby',
    title: '橄榄球是什么？先分清两种玩法',
    category: 'intro',
    summary: '英式橄榄球和美式橄榄球不是一回事，看之前先分清。',
    blocks: [
      {
        heading: '英式橄榄球（Rugby Union）',
        text: '15 人制，球员不穿厚重护具，只能向后传球，靠持续进攻和对抗推进。比赛 80 分钟，分上下半场。',
        bullets: ['不戴头盔和肩甲也能打', '传球只能向后或平行', '节奏连续，很少完全停下来'],
      },
      {
        heading: '美式橄榄球（American Football）',
        text: '11 人制，全身护具，允许向前传球，每个回合结束后重新列阵。比赛 60 分钟，分四节。',
        bullets: ['头盔、肩甲、护腿全套装备', '每档进攻有明确起止', '更强调战术板与专门分工'],
      },
      {
        heading: '新手怎么选',
        text: '想看连续对抗和体能消耗，选英式；想看战术设计和爆发力，选美式。本板块以英式橄榄球为主。',
      },
    ],
  },
  {
    id: 'pitch-and-ball',
    title: '场地、用球与比赛时长',
    category: 'intro',
    summary: '100 米长的场地、椭圆球和 H 型球门，是橄榄球最直观的三个符号。',
    blocks: [
      {
        heading: '场地',
        text: '标准场地长约 100 米、宽约 70 米，两端各有一个达阵区。达阵区深处立着 H 型球门。',
        bullets: ['中线开球', '两端达阵区各 10-22 米深', '边线外还有边线区'],
      },
      {
        heading: '用球',
        text: '椭圆形球，比篮球小、比排球硬，设计上更适合抱着跑和向后抛传。',
      },
      {
        heading: '时间',
        text: '英式 15 人制为 80 分钟，分上下半场各 40 分钟，中间休息约 10 分钟。',
      },
    ],
  },
  {
    id: 'scoring',
    title: '怎么得分：四种主要方式',
    category: 'rules',
    summary: '达阵 5 分、附加分 2 分、罚踢 3 分、落踢 3 分。',
    blocks: [
      {
        heading: '达阵（Try）· 5 分',
        text: '把球压到对方达阵区内地面即可得分，这是橄榄球最重要的得分方式。',
        bullets: ['持球进入达阵区并触地', '空中接球后落地达阵也算', '达阵位置影响附加分难度'],
      },
      {
        heading: '附加分（Conversion）· 2 分',
        text: '达阵后获得一次定点射门机会，球必须从 H 型球门横梁上方两柱之间穿过。',
      },
      {
        heading: '罚踢（Penalty Kick）· 3 分',
        text: '对方犯规后，可选择定点射门，也可以选择继续进攻或踢出边线。',
      },
      {
        heading: '落踢（Drop Goal）· 3 分',
        text: '比赛中把球先落地再踢向球门，常用于僵持阶段抢分。',
      },
    ],
  },
  {
    id: 'basic-rules',
    title: '基本规则与常见犯规',
    category: 'rules',
    summary: '不能向前传球、擒抱不能过高，是看懂比赛的两条主线。',
    blocks: [
      {
        heading: '向后传球',
        text: '持球队员只能把球向后或平行传给队友，向前只能自己抱着跑或用脚踢。',
        bullets: ['向前传会被判犯规', '球落地后可以继续争抢', '踢球是推进的重要手段'],
      },
      {
        heading: '擒抱（Tackle）',
        text: '防守方可以抱住持球者将其放倒，但必须低于肩部，不能抱颈、不能抬摔。',
        bullets: ['高位擒抱会被判罚', '擒抱后必须立即释放', '无球队员不能被冲撞'],
      },
      {
        heading: '争球与对抗',
        text: '比赛暂停后常见 Scrum（并列争球）、Ruck（拉克）和 Maul（冒尔），是橄榄球最独特的对抗形式。',
      },
      {
        heading: '常见犯规',
        text: '越位、向前传球、危险擒抱、在争球中违规用手，都会被判罚踢。',
      },
    ],
  },
  {
    id: 'positions',
    title: '位置与职责：15 人怎么分工',
    category: 'positions',
    summary: '8 名前锋负责对抗和争球，7 名后卫负责组织和得分。',
    blocks: [
      {
        heading: '前锋（Forwards）· 8 人',
        text: '身材更大、力量更强，负责争球、拉克、冒尔和推进。',
        bullets: ['支柱（Prop）：顶住并列争球', '钩球手（Hooker）：争球中钩球', '锁锋（Lock）：争边球与二次推进', '侧翼与八号位：跑动与抢断'],
      },
      {
        heading: '后卫（Backs）· 7 人',
        text: '速度更快、传球更细腻，负责把球送到边路并完成达阵。',
        bullets: ['传球手（Scrum-half）：串联攻防', '飞卫（Fly-half）：组织与踢球', '中锋（Centre）：突破与分球', '边锋（Wing）：速度与终结', '全卫（Full-back）：最后一道防线'],
      },
      {
        heading: '新手记住三个角色',
        text: '先记住钩球手、飞卫和边锋：一个负责争球，一个负责组织，一个负责得分。',
      },
    ],
  },
  {
    id: 'glossary',
    title: '常用术语速查',
    category: 'glossary',
    summary: '看懂解说常说的十几个词，观赛门槛立刻降一半。',
    blocks: [
      {
        heading: '比赛结构',
        text: 'Scrum、Lineout、Ruck、Maul 是比赛重新开始和对抗的四种主要形式。',
        bullets: [
          'Scrum 并列争球：8 对 8 顶推',
          'Lineout 争边球：球从边线抛入',
          'Ruck 拉克：倒地后争抢球权',
          'Maul 冒尔：站立状态下集体推挤',
        ],
      },
      {
        heading: '动作与判罚',
        text: 'Tackle 是擒抱，Offload 是倒地前传球，Knock-on 是球向前脱手，Penalty 是罚踢。',
        bullets: [
          'Try 达阵：5 分',
          'Conversion 附加分：2 分',
          'Yellow Card 黄牌：离场 10 分钟',
          'Red Card 红牌：直接罚下',
        ],
      },
    ],
  },
  {
    id: 'first-watch',
    title: '第一次看比赛怎么看',
    category: 'watching',
    summary: '别急着记规则，先盯住球和三个人。',
    blocks: [
      {
        heading: '先跟球',
        text: '橄榄球攻防转换很快，先看球在哪、往哪个方向推进，再慢慢理解阵型。',
      },
      {
        heading: '盯住三个关键人',
        text: '传球手决定节奏，飞卫决定进攻方向，边锋决定能不能得分。',
      },
      {
        heading: '听解说记三个词',
        text: '第一场只要听懂达阵、罚踢和向前传球，就足够跟下来了。',
        bullets: ['达阵后看附加分', '犯规后看是射门还是继续进攻', '听到哨声先看裁判手势'],
      },
    ],
  },
  {
    id: 'newbie-fitness',
    title: '想上场？先做这些体能准备',
    category: 'intro',
    summary: '橄榄球是跑、撞、摔、起的组合运动，体能准备要有针对性。',
    blocks: [
      {
        heading: '短距离加速',
        text: '橄榄球以 10-30 米爆发冲刺为主，训练中加入短冲刺和折返跑比长距离慢跑更有效。',
      },
      {
        heading: '核心与颈肩',
        text: '对抗中需要稳定躯干和颈肩，平板支撑、农夫行走、弹力带面拉都是不错的起点。',
      },
      {
        heading: '安全第一',
        text: '正式对抗前先练好落地与擒抱技术，佩戴护齿，循序渐进增加对抗强度。',
        bullets: ['先技术后对抗', '热身充分再冲刺', '有头晕或颈部不适应立即停止'],
      },
    ],
  },
];
