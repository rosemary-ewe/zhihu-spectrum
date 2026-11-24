// 预览用内置数据 —— 全部离线，不发起任何网络请求。
// 数据结构严格遵循 §4.1 契约；坐标与统计口径复刻 §6.6 的 finalize 规则。

import type { AnalyzeResult, AnswerCard, Cluster, SeedItem, Stance } from "@/lib/types";

export const SEEDS: SeedItem[] = [
  { id: "seed_01", question: "该不该裸辞？" },
  { id: "seed_02", question: "AI 会取代程序员吗？" },
  { id: "seed_03", question: "30 岁该不该读博？" },
  { id: "seed_04", question: "年轻人要不要躺平？" },
  { id: "seed_05", question: "北漂值得吗？" },
];

/** §8.3 立场配色，逐字冻结。 */
export const STANCE_COLOR: Record<Stance, string> = {
  支持: "#10B981",
  反对: "#EF4444",
  中立: "#6B7280",
  视情况而定: "#F59E0B",
};

/** §6.6 X_BASE，逐字冻结。 */
const X_BASE: Record<Stance, number> = {
  支持: 1.0,
  中立: 0.0,
  视情况而定: 0.35,
  反对: -1.0,
};

export const STANCE_ORDER: Stance[] = ["支持", "反对", "中立", "视情况而定"];

type MockAnswer = { author: string; upvotes: number; key_quote: string; preview: string };
type MockCluster = { label: string; stance: Stance; emotion: number; answers: MockAnswer[] };
type MockDataset = { total_answers: number; clusters: MockCluster[] };

const DATASETS: Record<string, MockDataset> = {
  "该不该裸辞？": {
    total_answers: 24,
    clusters: [
      {
        label: "缓冲金",
        stance: "视情况而定",
        emotion: 2,
        answers: [
          {
            author: "匿名用户",
            upvotes: 3210,
            key_quote: "存了两年钱才走，体验完全不同",
            preview:
              "我 28 岁从大厂裸辞，当时账户里有 18 万存款，房租压力不大。真正让人崩溃的不是没工作，而是没有缓冲期。建议先准备 6 个月生活费，再谈裸辞这件事。",
          },
          {
            author: "知乎用户 8842",
            upvotes: 1204,
            key_quote: "关键看你有没有非走不可的理由",
            preview:
              "裸辞这件事本身没有对错，要看你是因为被消耗到没法工作，还是单纯不想干。前者该走，后者该忍到交接完再走。分情况讨论才是成年人的答案。",
          },
          {
            author: "老陈",
            upvotes: 688,
            key_quote: "能重新上岸的裸辞才叫选择",
            preview:
              "我见过太多人说裸辞是为了休息，结果三个月后连面试的力气都没有了。先看清自己手上有没有可复用的技能和存款，再决定要不要走这一步。",
          },
        ],
      },
      {
        label: "果断走",
        stance: "支持",
        emotion: 4,
        answers: [
          {
            author: "大橘",
            upvotes: 5120,
            key_quote: "命比 KPI 重要，走就完事了",
            preview:
              "在上一家做到每天靠安眠药睡觉，体检报告一整页箭头。辞职第二个月我整个人活过来了。人生的有些成本不能一直算在明面上，健康垮了多少钱都换不回来。",
          },
          {
            author: "小满",
            upvotes: 2310,
            key_quote: "不该把青春耗在消耗你的地方",
            preview:
              "如果一份工作让你长期自我怀疑，那它就已经在亏欠你了。我裸辞后休息了 40 天，重新学了一门工具，反而进了更好的团队。留下来才是真正的沉没成本。",
          },
          {
            author: "阿泽",
            upvotes: 990,
            key_quote: "拖着才最贵",
            preview:
              "每天在工位上想着辞职，本身就是双重消耗。要么认真找下家，要么痛快走人。最怕的是嘴上说了三年要走，身体还在熬第四年。",
          },
        ],
      },
      {
        label: "找下家",
        stance: "反对",
        emotion: 4,
        answers: [
          {
            author: "李工",
            upvotes: 4320,
            key_quote: "忍不了也要找下家",
            preview:
              "我身边裸辞的人里，能在一个月内找到更好工作的不到三成。职场看的是持续输出，空窗期越长，谈薪越被动。别拿情绪当决策依据。",
          },
          {
            author: "魏先生",
            upvotes: 1870,
            key_quote: "房贷不会等你调整心态",
            preview:
              "35 岁以后裸辞的风险不是找不到工作，是找到的工作比原来差一档。先把下家谈妥再提离职，这才是对家庭负责的做法。",
          },
          {
            author: "匿名用户",
            upvotes: 640,
            key_quote: "不建议在没有下家时裸辞",
            preview:
              "不是说不能辞职，是不要在没有出口的情况下辞职。手里留着一份工作，你才有资格挑下一份。冲动裸辞最后大概率是将就。",
          },
        ],
      },
      {
        label: "空窗失控",
        stance: "反对",
        emotion: 5,
        answers: [
          {
            author: "王女士",
            upvotes: 1520,
            key_quote: "空窗三个月，人会废掉",
            preview:
              "我朋友裸辞后第一周很爽，第二周开始焦虑，第三个月投简历没人回，最后随便签了一家小公司，工资比原来低三成。这种代价没人提前告诉你。",
          },
          {
            author: "匿名用户",
            upvotes: 430,
            key_quote: "没有节奏的人会被节奏打败",
            preview:
              "上班再糟也有作息和社交，裸辞把这些全抽走了。自我管理能力一般的人，裸辞只是提前进入休假，然后进入恐慌。",
          },
        ],
      },
      {
        label: "身体优先",
        stance: "支持",
        emotion: 5,
        answers: [
          {
            author: "阿 May",
            upvotes: 2860,
            key_quote: "身体报警的时候别讲道理",
            preview:
              "我同事硬撑到住院，出院后第一件事就是辞职。早走一步，省下的可能是半年的恢复期。别等身体替你按下暂停键。",
          },
          {
            author: "匿名用户",
            upvotes: 720,
            key_quote: "烂环境不会因为你忍就变好",
            preview:
              "有问题的团队领导不会因为你的坚持而改变，只会把你的忍耐当成廉价资源。及时止损不是逃避，是止损。",
          },
        ],
      },
      {
        label: "各有活法",
        stance: "中立",
        emotion: 1,
        answers: [
          {
            author: "路人甲",
            upvotes: 340,
            key_quote: "这个问题没有统一答案",
            preview:
              "有人裸辞进了更好的公司，有人裸辞后半年没工作，样本差异太大。能说的只有一句：想清楚最坏的结果你接不接受。",
          },
          {
            author: "观察者",
            upvotes: 210,
            key_quote: "取决于财务和行业周期",
            preview:
              "同一句裸辞，在互联网上行期和下行期是两个结果，在有大额存款和无存款的人身上也是两个结果。脱离条件谈该不该没有意义。",
          },
        ],
      },
    ],
  },

  "AI 会取代程序员吗？": {
    total_answers: 20,
    clusters: [
      {
        label: "先出局",
        stance: "支持",
        emotion: 3,
        answers: [
          {
            author: "匿名用户",
            upvotes: 4120,
            key_quote: "被取代的是只会拼接口的人",
            preview:
              "现在 AI 已经能在一个下午写完一个后台模块，测试还比人稳。真正被替代的是那些只会照着文档拼接口的人，这部分岗位三年内会明显收缩。",
          },
          {
            author: "老周",
            upvotes: 2870,
            key_quote: "需求方已经开始自己动手了",
            preview:
              "我们公司产品经理直接用 AI 生成原型和部分脚本，留给开发的量肉眼可见地减少。不是说要裁人，是同样的人要干更多的活。",
          },
          {
            author: "边缘人",
            upvotes: 1330,
            key_quote: "招聘要求今年已经变了",
            preview:
              "去年面试还在问八股，今年直接让你用 AI 现场改一个真实仓库。能写出方案的人少了，能给出判断的人变贵了。",
          },
        ],
      },
      {
        label: "工具论",
        stance: "反对",
        emotion: 2,
        answers: [
          {
            author: "编译器恐惧者",
            upvotes: 5320,
            key_quote: "从汇编到现在，程序员一直没被取代",
            preview:
              "每一次工具升级都会有人喊程序员要没了，编译器、框架、云服务都是这样。结果是人从重复劳动里解放出来，去做更复杂的事。",
          },
          {
            author: "匿名用户",
            upvotes: 2410,
            key_quote: "写代码从来不是工作里最贵的部分",
            preview:
              "最贵的是理解需求、权衡方案、承担后果。AI 能生成代码，但没人愿意让它签字负责。责任在哪，岗位就在哪。",
          },
          {
            author: "张工",
            upvotes: 1580,
            key_quote: "复杂系统不是靠补全拼出来的",
            preview:
              "大规模系统的难点在边界、在历史包袱、在线上事故的那十五分钟。这些不是模型读几千万行代码就能替你把锅背下来的。",
          },
        ],
      },
      {
        label: "需求涨",
        stance: "反对",
        emotion: 3,
        answers: [
          {
            author: "匿名用户",
            upvotes: 1960,
            key_quote: "软件饥饿是无限的",
            preview:
              "企业的需求永远排不完，效率提高一倍，需求就会涨两倍。程序员不会消失，只会从写页面变成堆更多的系统。",
          },
          {
            author: "陈默",
            upvotes: 870,
            key_quote: "门槛降了，天花板反而更高",
            preview:
              "人人都会写一点代码之后，真正稀缺的是能做架构判断、能把人组织起来的人。低端供给变多，不代表高端变少。",
          },
        ],
      },
      {
        label: "门槛已崩",
        stance: "支持",
        emotion: 4,
        answers: [
          {
            author: "匿名用户",
            upvotes: 3050,
            key_quote: "外包和初级测试已经在被替代",
            preview:
              "我朋友的创业公司一共三个人，没有专职前端，全靠 AI 加一个懂业务的人。这种事在五年前是不可能的。",
          },
          {
            author: "小赵",
            upvotes: 1180,
            key_quote: "别把行业规模当成个人护城河",
            preview:
              "行业还在长，不代表你的岗位还在。AI 让一个人干三个人的活，那两个人去哪，这个问题一直没人正面回答。",
          },
        ],
      },
      {
        label: "难以定论",
        stance: "中立",
        emotion: 1,
        answers: [
          {
            author: "谨慎乐观",
            upvotes: 620,
            key_quote: "取决于你站在哪个位置",
            preview:
              "做基建的和做业务的感受完全不同，做五年和做十五年的判断也完全不同。现在下结论太早，但把 AI 用熟肯定不亏。",
          },
          {
            author: "匿名用户",
            upvotes: 380,
            key_quote: "我在等一次真正的裁撤数据",
            preview:
              "目前看到的多是岗位结构变化，还没有看到大规模的净减少。等两三年后的招聘数据出来，再谈取代不迟。",
          },
        ],
      },
    ],
  },

  "30 岁该不该读博？": {
    total_answers: 19,
    clusters: [
      {
        label: "看长线",
        stance: "支持",
        emotion: 3,
        answers: [
          {
            author: "博士在读",
            upvotes: 3120,
            key_quote: "三十岁读博不算晚，四十岁才叫晚",
            preview:
              "我 31 岁辞职读博，同学里有 40 岁的。真正决定成败的不是年龄，是你有没有一个能让你坚持下去的问题。",
          },
          {
            author: "匿名用户",
            upvotes: 1980,
            key_quote: "有些行业没有博士就是天花板",
            preview:
              "高校、研究所、部分医药和材料岗位，博士是硬门槛。你三十岁不读，三十五岁还得读，不如早一点读。",
          },
          {
            author: "老许",
            upvotes: 1040,
            key_quote: "把五年当成一次转型",
            preview:
              "如果读博能让你换到一个更想要的赛道，五年不算长。人生还有三十年要工作，别被一个年龄数字吓住。",
          },
        ],
      },
      {
        label: "成本高",
        stance: "反对",
        emotion: 3,
        answers: [
          {
            author: "匿名用户",
            upvotes: 4210,
            key_quote: "三十五岁毕业，简历全是劣势",
            preview:
              "博士毕业时你 35 岁，同龄人已经是小组负责人。企业招聘看的是产出，不是学位，你的起薪可能比本科同学低。",
          },
          {
            author: "冷眼",
            upvotes: 2360,
            key_quote: "读博的风险被严重低估",
            preview:
              "延毕率、导师的人品、课题的运气，这三件事任何一件出问题，你的五年就白扔了。三十岁没有多少试错空间。",
          },
          {
            author: "匿名用户",
            upvotes: 1180,
            key_quote: "机会成本要算清楚",
            preview:
              "五年不工作的收入损失，加上学费和生活费，是一笔很实在的账。别只谈理想，把数字算出来再决定。",
          },
        ],
      },
      {
        label: "看导师",
        stance: "视情况而定",
        emotion: 2,
        answers: [
          {
            author: "过来人",
            upvotes: 2740,
            key_quote: "专业选错，读博就是灾难",
            preview:
              "工科有横向项目还能积累，某些纯文科方向读完连就业方向都找不到。要看专业、看导师、看课题有没有产业出口。",
          },
          {
            author: "匿名用户",
            upvotes: 890,
            key_quote: "先搞清楚你要的是学位还是能力",
            preview:
              "为了学术理想读博，和为了一个编制读博，是完全不同的路径。视情况而定，别拿别人的答案套自己。",
          },
        ],
      },
      {
        label: "逃避之选",
        stance: "反对",
        emotion: 4,
        answers: [
          {
            author: "匿名用户",
            upvotes: 3520,
            key_quote: "逃避换来的五年会更难受",
            preview:
              "很多人读博是因为不想面对职场，结果博士阶段的压力更大，还多了一层毕不了业的恐惧。逃避从来不解决问题。",
          },
          {
            author: "清醒一点",
            upvotes: 1260,
            key_quote: "先工作两年再回来也不迟",
            preview:
              "没想清楚就冲进去，大概率是要后悔的。先去工作，知道自己缺什么，再决定要不要读。",
          },
        ],
      },
      {
        label: "换条赛道",
        stance: "支持",
        emotion: 4,
        answers: [
          {
            author: "转专业者",
            upvotes: 2110,
            key_quote: "我用读博换了专业",
            preview:
              "本科是材料，读博转到了计算方向，现在做的工作和五年前完全不搭边。对想换赛道的人来说，读博是最彻底的一条路。",
          },
          {
            author: "匿名用户",
            upvotes: 740,
            key_quote: "三十岁的判断力比二十岁强",
            preview:
              "二十多岁读博多半是被推着走，三十岁读博是你自己算过账的选择。这一点比年龄重要得多。",
          },
        ],
      },
    ],
  },

  "年轻人要不要躺平？": {
    total_answers: 22,
    clusters: [
      {
        label: "不陪演",
        stance: "支持",
        emotion: 4,
        answers: [
          {
            author: "打工三年",
            upvotes: 6210,
            key_quote: "不是躺平，是不陪演",
            preview:
              "每天加班到十点，涨薪三百块，老板还在讲格局。我把不用花的钱省下来，把命留给自己，这不叫躺平，这叫退出这场不划算的交易。",
          },
          {
            author: "匿名用户",
            upvotes: 3340,
            key_quote: "认清天花板之后人就轻松了",
            preview:
              "房子买不起，户口落不下，升职轮不到。想明白这些之后，我不再拿命去换一个够不着的目标，反而睡得着了。",
          },
          {
            author: "阿凉",
            upvotes: 1760,
            key_quote: "低欲望是被逼出来的理性",
            preview:
              "不是我不想努力，是努力和回报之间的斜率变了。现在我把力气花在能自己掌控的事情上，比如身体、技能和存款。",
          },
        ],
      },
      {
        label: "还得卷",
        stance: "反对",
        emotion: 4,
        answers: [
          {
            author: "逆风",
            upvotes: 5460,
            key_quote: "躺平的代价三十五岁才知道",
            preview:
              "年轻的时候觉得无所谓，等你上有老下有小，才发现前十年省下来的力气，全要加倍还回去。竞争力是要靠时间攒的。",
          },
          {
            author: "老林",
            upvotes: 2980,
            key_quote: "嘴上躺平的人往往最拼",
            preview:
              "我见过太多喊着躺平的同事，悄悄考了证、做了副业、跳了槽。真躺的人不会说，说的都是不想让你知道他在跑。",
          },
          {
            author: "匿名用户",
            upvotes: 1420,
            key_quote: "别把情绪当人生规划",
            preview:
              "一时的累可以休息，但不能把放弃包装成通透。躺平解决的是今天的心情，解决不了明天的问题。",
          },
        ],
      },
      {
        label: "适度躺平",
        stance: "视情况而定",
        emotion: 2,
        answers: [
          {
            author: "半躺人士",
            upvotes: 2240,
            key_quote: "分清楚躺平和休息",
            preview:
              "如果我说的躺平是不再盲目加班、不再为了面子消费，那它是好事。如果是不工作、不学习、不负责，那就是另一件事了。要看情况。",
          },
          {
            author: "匿名用户",
            upvotes: 960,
            key_quote: "取决于你有没有底牌",
            preview:
              "家里有房有存款的人躺平叫生活方式，背着房租的人躺平叫慢性自杀。同样一个词，代价完全不同。",
          },
        ],
      },
      {
        label: "时代所迫",
        stance: "支持",
        emotion: 5,
        answers: [
          {
            author: "匿名用户",
            upvotes: 3890,
            key_quote: "努力的门槛被抬高了",
            preview:
              "以前努力能换来一套房，现在努力能换来不失业。当投入产出比彻底失衡，放弃不是懒惰，是算过账之后的选择。",
          },
          {
            author: "凉白开",
            upvotes: 1310,
            key_quote: "别把系统问题说成个人问题",
            preview:
              "一个让所有人都在拼命却买不起房的环境，问题不在个人够不够努力。躺平是弱者唯一还能用的表达方式。",
          },
        ],
      },
      {
        label: "没人在躺",
        stance: "中立",
        emotion: 2,
        answers: [
          {
            author: "观察",
            upvotes: 780,
            key_quote: "网上躺平，线下都在跑",
            preview:
              "看数据，加班时长没有下降，考证人数逐年上升。躺着喊口号的和真正在跑的，可能根本不是同一批人。",
          },
          {
            author: "匿名用户",
            upvotes: 460,
            key_quote: "这是个情绪词，不是个计划",
            preview:
              "它更像一句发泄，而不是一套人生方案。骂完之后该上班还得上班，所以别把网络情绪当成社会趋势。",
          },
        ],
      },
    ],
  },

  "北漂值得吗？": {
    total_answers: 21,
    clusters: [
      {
        label: "天花板",
        stance: "支持",
        emotion: 3,
        answers: [
          {
            author: "八年北漂",
            upvotes: 4870,
            key_quote: "天花板，不是下限",
            preview:
              "在北京能接触到行业里最顶尖的人和最新的项目，这种密度在其他城市很难复制。苦是真的，但机会也是真的。",
          },
          {
            author: "匿名用户",
            upvotes: 2610,
            key_quote: "熬过前五年就有复利",
            preview:
              "前五年确实难，房租、通勤、加班一起压。但人脉、视野和薪资增长是复利的，第八年我的收入是第五年的两倍。",
          },
          {
            author: "林深",
            upvotes: 1450,
            key_quote: "小城的稳定是有代价的",
            preview:
              "回老家轻松，但你会发现自己做的事十年不变。如果你还在意成长，北漂仍然是最直接的路径。",
          },
        ],
      },
      {
        label: "房租贵",
        stance: "反对",
        emotion: 4,
        answers: [
          {
            author: "匿名用户",
            upvotes: 5340,
            key_quote: "工资的一半交给了房东",
            preview:
              "月薪两万，房租七千，通勤两小时，剩下的钱和老家月薪八千差不多。算完这笔账我就不明白自己在坚持什么。",
          },
          {
            author: "北漂第六年",
            upvotes: 2890,
            key_quote: "留下来需要的不只是努力",
            preview:
              "没有户口，孩子的教育就是一道过不去的坎。努力能解决工资，解决不了身份。",
          },
          {
            author: "匿名用户",
            upvotes: 1120,
            key_quote: "通勤偷走的是生活",
            preview:
              "每天挤两小时地铁，回家只剩洗漱的力气。北京给了我一份工作，但没给我生活。",
          },
        ],
      },
      {
        label: "看阶段",
        stance: "视情况而定",
        emotion: 2,
        answers: [
          {
            author: "理性派",
            upvotes: 2080,
            key_quote: "三十岁前和三十五岁后是两个问题",
            preview:
              "年轻的时候北漂是积累，三十五岁以后要看你有没有把积累变成筹码。没有的话，回去也是理性选择。",
          },
          {
            author: "匿名用户",
            upvotes: 860,
            key_quote: "看家里需不需要你",
            preview:
              "父母身体好，你可以拼；父母需要照顾，谈值不值得就没意义了。要看情况。",
          },
        ],
      },
      {
        label: "攒够就走",
        stance: "中立",
        emotion: 2,
        answers: [
          {
            author: "匿名用户",
            upvotes: 1680,
            key_quote: "把北京当跳板而不是终点",
            preview:
              "在北京攒能力、攒钱、攒履历，然后去一个生活成本更低的地方兑现。不必非要留下来，也不必急着走。",
          },
          {
            author: "规划中",
            upvotes: 520,
            key_quote: "我给自己的期限是五年",
            preview:
              "五年内把该拿的东西拿到，拿不到就走。有期限的北漂比没有终点的北漂清醒得多。",
          },
        ],
      },
      {
        label: "回乡也好",
        stance: "反对",
        emotion: 3,
        answers: [
          {
            author: "回乡者",
            upvotes: 2380,
            key_quote: "回来之后我才开始生活",
            preview:
              "老家有房有车，通勤十分钟，父母在身边，工资少了四成但存款反而多了。值得不值得，看你要的是什么。",
          },
          {
            author: "匿名用户",
            upvotes: 690,
            key_quote: "别把逃离当成失败",
            preview:
              "回去不是认输，是换一种分配方式。人生不是只有一条赛道。",
          },
        ],
      },
    ],
  },
};

/** 任意问题（不在 5 个示例里）走通用骨架，保证演示时始终有图可看。 */
function genericDataset(question: string): MockDataset {
  const q = question.replace(/[？?。！!]+$/, "") || "这个问题";
  return {
    total_answers: 18,
    clusters: [
      {
        label: "明确支持",
        stance: "支持",
        emotion: 3,
        answers: [
          {
            author: "匿名用户",
            upvotes: 3120,
            key_quote: `关于${q}，我的答案很明确`,
            preview: `没必要绕弯子，${q}这件事我是赞成的。身边做成的例子并不少，真正的问题从来不是该不该，而是你愿不愿意承担代价。`,
          },
          {
            author: "小北",
            upvotes: 1240,
            key_quote: "该做的时候别犹豫",
            preview: `很多事情过了那个时间点就没有窗口了。${q}这一类选择，我建议在还能承担风险的时候早点做。`,
          },
        ],
      },
      {
        label: "明确反对",
        stance: "反对",
        emotion: 4,
        answers: [
          {
            author: "匿名用户",
            upvotes: 2890,
            key_quote: "别被口号带着走",
            preview: `看起来很美，落到自己身上就是另一回事。${q}这种问题，我见过太多人冲动之后后悔的例子。`,
          },
          {
            author: "老周",
            upvotes: 1560,
            key_quote: "先看清楚代价再谈选择",
            preview: `任何选择都有成本，别只看成功的那一小部分人。把最坏的情况写下来，你还愿意做吗？不愿意就别做。`,
          },
        ],
      },
      {
        label: "看情况",
        stance: "视情况而定",
        emotion: 2,
        answers: [
          {
            author: "理性派",
            upvotes: 2010,
            key_quote: "分情况讨论才是答案",
            preview: `不同的人、不同的阶段，结论完全不同。脱离条件直接回答该不该，本身就不负责任。`,
          },
          {
            author: "匿名用户",
            upvotes: 730,
            key_quote: "取决于你手上有什么牌",
            preview: `有的人输得起，有的人输不起。同一个问题放在两种人身上，答案当然是相反的。`,
          },
        ],
      },
      {
        label: "情绪反对",
        stance: "反对",
        emotion: 5,
        answers: [
          {
            author: "匿名用户",
            upvotes: 1880,
            key_quote: "这套说法我一个字都不信",
            preview: `说得好听，真到执行的时候全是在甩锅。别拿鸡汤糊弄人，普通人犯了错没人替他兜底。`,
          },
          {
            author: "不吐不快",
            upvotes: 640,
            key_quote: "站着说话不腰疼",
            preview: `提建议的人从来不承担后果。这事的门槛被严重低估了，代价最后都是自己扛。`,
          },
        ],
      },
      {
        label: "中立观望",
        stance: "中立",
        emotion: 1,
        answers: [
          {
            author: "旁观者",
            upvotes: 410,
            key_quote: "先看看再说",
            preview: `目前没有足够的信息支撑一个确定结论。与其站队，不如把情况了解清楚，再结合自己的条件判断。`,
          },
          {
            author: "匿名用户",
            upvotes: 260,
            key_quote: "两种说法都有道理",
            preview: `支持的和反对的都能举出例子，说明这个问题本身就依赖前提。前提不同，结论自然不同。`,
          },
        ],
      },
    ],
  };
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** 按 §6.6 finalize 的口径把数据装配成 AnalyzeResult（x/y/is_gap/cluster_id 全部算出）。 */
export function buildResult(ds: MockDataset): AnalyzeResult {
  let counter = 0;

  const enriched = ds.clusters.map((c) => {
    const answers: AnswerCard[] = c.answers
      .map((a) => {
        const n = ++counter;
        return {
          answer_id: `a${n}`,
          author: a.author,
          upvotes: a.upvotes,
          key_quote: a.key_quote,
          content_preview: a.preview,
          original_url: `https://www.zhihu.com/question/0/answer/${n}`,
        };
      })
      .sort((a, b) => b.upvotes - a.upvotes);

    return {
      label: c.label,
      stance: c.stance,
      emotion: c.emotion,
      answers,
      answer_count: answers.length,
      total_upvotes: answers.reduce((s, a) => s + a.upvotes, 0),
    };
  });

  // y = 按 total_upvotes 降序的 0 基排名
  const yRank = new Map<number, number>();
  enriched
    .map((c, i) => ({ i, upvotes: c.total_upvotes }))
    .sort((a, b) => b.upvotes - a.upvotes)
    .forEach((row, rank) => yRank.set(row.i, rank));

  // x = X_BASE[stance] * 0.85 + (i - (n_same_stance - 1) / 2) * 0.28
  const nByStance = new Map<Stance, number>();
  enriched.forEach((c) => nByStance.set(c.stance, (nByStance.get(c.stance) ?? 0) + 1));
  const seenByStance = new Map<Stance, number>();

  const clusters: Cluster[] = enriched.map((c, i) => {
    const n = nByStance.get(c.stance) ?? 1;
    const k = seenByStance.get(c.stance) ?? 0;
    seenByStance.set(c.stance, k + 1);

    return {
      cluster_id: `c${i + 1}`,
      label: c.label,
      stance: c.stance,
      answer_count: c.answer_count,
      total_upvotes: c.total_upvotes,
      avg_emotion: round2(c.emotion),
      is_gap: c.answer_count <= 2,
      x: round2(X_BASE[c.stance] * 0.85 + (k - (n - 1) / 2) * 0.28),
      y: yRank.get(i) ?? 0,
      answers: c.answers,
    };
  });

  return {
    clusters,
    meta: {
      total_answers: ds.total_answers,
      valid_answers: clusters.reduce((s, c) => s + c.answer_count, 0),
      elapsed_ms: 0,
      from_cache: false,
      timings: { pull_ms: 0, extract_ms: 0, cluster_ms: 0 },
    },
  };
}

export function resultFor(question: string): AnalyzeResult {
  const ds = DATASETS[question.trim()] ?? genericDataset(question.trim());
  return buildResult(ds);
}
