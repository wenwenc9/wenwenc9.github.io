export type RouteDifficulty = "轻松" | "进阶" | "挑战";
export type RouteKind = "lake" | "coast" | "park" | "hills" | "city";

export interface CyclingRoute {
  id: string;
  name: string;
  en: string;
  district: string;
  kind: RouteKind;
  kindLabel: string;
  distance: number;
  duration: string;
  difficulty: RouteDifficulty;
  bestTime: string;
  start: string;
  transport: string;
  surface: string;
  highlights: string[];
  cautions: string[];
  summary: string;
  image: string;
  imageAlt: string;
  color: string;
  tags: string[];
}

export const cyclingRoutes: CyclingRoute[] = [
  {
    id: "xili-lake",
    name: "西丽湖环湖线",
    en: "XILI LAKE LOOP",
    district: "南山区",
    kind: "lake",
    kindLabel: "湖光山色",
    distance: 12,
    duration: "1–1.5 小时",
    difficulty: "轻松",
    bestTime: "清晨 06:30–09:00",
    start: "西丽湖牌坊 / 西丽湖度假村",
    transport: "地铁 5 / 7 号线西丽站，出站后骑行接入；或公交至西丽湖牌坊",
    surface: "环湖绿道 + 少量城市道路",
    highlights: ["湖面晨雾与落羽杉", "荔枝林间的林荫绿道", "大沙河生态长廊北端"],
    cautions: ["周末上午人流较多，控制车速", "部分路段与行人共享，礼让优先", "雨后栈道湿滑"],
    summary: "最像“深圳隐藏后花园”的一条线。从西丽湖牌坊出发，绕湖一圈再顺路接一段大沙河绿道，树荫密、坡度缓，适合第一次骑长距离。",
    image: "/gallery/xili-lake.jpg",
    imageAlt: "西丽湖环湖线概念插画：青绿湖水、落羽杉与骑行者",
    color: "#2f6b4f",
    tags: ["环湖", "林荫", "新手友好", "晨骑"],
  },
  {
    id: "shenzhen-bay",
    name: "深圳湾滨海线",
    en: "SHENZHEN BAY COAST",
    district: "南山 · 福田",
    kind: "coast",
    kindLabel: "城市海岸",
    distance: 16,
    duration: "1.5–2 小时",
    difficulty: "轻松",
    bestTime: "傍晚 17:00–19:30 / 日出前后",
    start: "深圳湾公园地铁站 D2 口 / 日出剧场",
    transport: "地铁 9 号线深圳湾公园站 D2 / A 口，出站即有共享单车",
    surface: "滨海休闲带铺装绿道，几乎全程平路",
    highlights: ["人才公园天际线", "弯月山谷与日出剧场", "K11 ECOAST 海上世界方向", "候鸟季（11–3 月）观鸟"],
    cautions: ["热门时段骑行道实行预约或分流管理，出发前看“深圳湾公园”公告", "候鸟季部分滨海段禁骑，需绕行", "周末傍晚人流密集，建议慢骑"],
    summary: "深圳最经典的城市海岸线。从深圳湾公园一路向西，左边是红树林与候鸟，右边是春笋与后海天际线，骑到日落再回头。",
    image: "/gallery/shenzhen-bay.jpg",
    imageAlt: "深圳湾滨海线概念插画：日落、海面、深圳湾大桥与骑行道",
    color: "#e86a3c",
    tags: ["滨海", "日落", "城市天际线", "观鸟"],
  },
  {
    id: "qianhai",
    name: "前海湾日落线",
    en: "QIANHAI SUNSET RIDE",
    district: "宝安区",
    kind: "coast",
    kindLabel: "城市海岸",
    distance: 6,
    duration: "40–60 分钟",
    difficulty: "轻松",
    bestTime: "日落前 1 小时",
    start: "欢乐港湾（湾区之光摩天轮）",
    transport: "地铁 5 号线宝华站 A1 口，或临海站 B2 口，步行至欢乐港湾",
    surface: "滨海步道 + 桥下绿道，全程平路",
    highlights: ["广深沿江高速桥下遮阴段", "西湾红树林公园", "摩天轮与海边落日"],
    cautions: ["滨海段部分区域人车混行，注意行人", "海边风大，注意保暖与控车", "桥下段灯光较暗，夜骑开车灯"],
    summary: "不想骑太远、又想看一场完整日落时的首选。几乎全程有桥荫，坡度为零，从摩天轮慢慢晃到西湾红树林。",
    image: "/gallery/qianhai.jpg",
    imageAlt: "前海湾日落线概念插画：暖橙落日、摩天轮剪影与跨海大桥",
    color: "#d85a35",
    tags: ["日落", "短途", "桥荫", "亲子友好"],
  },
  {
    id: "shiyan-lake",
    name: "石岩湖环湖线",
    en: "SHIYAN LAKE LOOP",
    district: "宝安区 · 光明区",
    kind: "lake",
    kindLabel: "湖光山色",
    distance: 30.8,
    duration: "2.5–3.5 小时",
    difficulty: "进阶",
    bestTime: "清晨或下午 15:00 后",
    start: "石岩湖湿地公园",
    transport: "地铁 6 号线上屋站 C 口，出站找共享单车或骑入湿地公园",
    surface: "透水软性路面为主，含部分木栈道与少量爬坡",
    highlights: ["俯仰之间观景台", "陌上花公园花海", "五亩田田园段", "青草排公园与水库全景"],
    cautions: ["沿途补给点很少，务必自带 1L 以上饮水与能量补给", "部分木栈道禁止骑行，需下车推行", "夏季午后暴晒，建议清晨出发"],
    summary: "深圳少有的超长环湖绿道，30 公里一路串起湿地、花海和田野。风景开阔、爬升温和，但补给少，适合把它当作一次小型拉练。",
    image: "/gallery/shiyan-lake.jpg",
    imageAlt: "石岩湖环湖线概念插画：层叠青山、湖面与蜿蜒绿道",
    color: "#3a6d8c",
    tags: ["环湖", "长距离", "拉练", "花海"],
  },
  {
    id: "guangming",
    name: "光明环线 · 虹桥公园",
    en: "GUANGMING LOOP",
    district: "光明区",
    kind: "park",
    kindLabel: "郊野探索",
    distance: 6,
    duration: "1–2 小时",
    difficulty: "轻松",
    bestTime: "下午 16:00 后，日落最佳",
    start: "虹桥公园 / 光明科学城展示中心",
    transport: "地铁 6 号线凤凰城站或光明站，换乘公交至虹桥公园",
    surface: "城市绿道 + 郊野缓坡，含少量木质栈道",
    highlights: ["4 公里红色虹桥", "大顶岭森林公园", "光明科学城草坪", "网红三桥（需下车推行）"],
    cautions: ["虹桥主桥为步行景观桥，骑行需按现场指引下车推行", "周边部分郊野绿道坡度起伏，注意控速", "节假日停车位紧张，建议公共交通"],
    summary: "光明区最出片的一段红色飘带。6 公里小环对新手非常友好，骑完可以去大顶岭挑战“极限坡道”，也可以在草坪上等一场日落。",
    image: "/gallery/guangming.jpg",
    imageAlt: "光明环线概念插画：红色虹桥蜿蜒穿过青绿山林与草坪",
    color: "#c94a37",
    tags: ["公园", "新手友好", "出片", "日落"],
  },
  {
    id: "yantian-hills",
    name: "盐田半山线",
    en: "YANTIAN HILLS",
    district: "盐田区",
    kind: "hills",
    kindLabel: "山野爬坡",
    distance: 23,
    duration: "2.5–3.5 小时",
    difficulty: "挑战",
    bestTime: "清晨 06:00–09:00",
    start: "海山公园 / 恩上公路入口",
    transport: "地铁 8 号线海山站，骑行进入盐田半山公园带",
    surface: "盘山公路 + 半山绿道，累计爬升明显",
    highlights: ["恩上公路 S 弯", "半山观景台俯瞰盐田港", "恩上湿地与梧桐山方向山脊"],
    cautions: ["盘山路段弯急坡陡，务必戴头盔、控速下坡", "仅适合有骑行经验者，不建议夜骑", "山间天气多变，带防风层与足够饮水"],
    summary: "从海山站出发一路盘上盐田半山，S 弯、港口与山脊依次展开。这是全站难度最高的一条线，也是一次酣畅的爬坡训练。",
    image: "/gallery/yantian-hills.jpg",
    imageAlt: "盐田半山线概念插画：蜿蜒盘山路、集装箱港口与层叠山脊",
    color: "#4a6b4a",
    tags: ["爬坡", "山野", "港口视角", "进阶"],
  },
];

export const routeKinds: { value: "all" | RouteKind; label: string }[] = [
  { value: "all", label: "全部路线" },
  { value: "lake", label: "环湖" },
  { value: "coast", label: "海岸" },
  { value: "park", label: "公园" },
  { value: "hills", label: "山野" },
];

export const routeDifficulties: ("all" | RouteDifficulty)[] = ["all", "轻松", "进阶", "挑战"];

export interface GalleryItem {
  id: string;
  routeId: string;
  title: string;
  en: string;
  location: string;
  time: string;
  image: string;
  caption: string;
  aspect: "wide" | "tall" | "square";
}

export const galleryItems: GalleryItem[] = [
  {
    id: "xili",
    routeId: "xili-lake",
    title: "湖面起雾之前",
    en: "BEFORE THE MIST LIFTS",
    location: "西丽湖 · 落羽杉栈道",
    time: "06:40",
    image: "/gallery/xili-lake.jpg",
    caption: "清晨六点四十，湖面还没醒。车轮压过潮湿的绿道，惊起一串白鹭。",
    aspect: "wide",
  },
  {
    id: "shenzhen-bay",
    routeId: "shenzhen-bay",
    title: "把日落骑成一条线",
    en: "CHASING THE SUNSET LINE",
    location: "深圳湾公园 · 滨海栈道",
    time: "17:50",
    image: "/gallery/shenzhen-bay.jpg",
    caption: "太阳落到春笋背后的时候，整条海岸线都变成了橘色。",
    aspect: "tall",
  },
  {
    id: "guangming",
    routeId: "guangming",
    title: "红色飘带",
    en: "A RED RIBBON IN THE HILLS",
    location: "光明区 · 虹桥公园",
    time: "16:20",
    image: "/gallery/guangming.jpg",
    caption: "四公里的虹桥悬在山谷之间，骑到草坪上回头看，才明白它为什么叫飘带。",
    aspect: "square",
  },
  {
    id: "shiyan",
    routeId: "shiyan-lake",
    title: "三十公里的湖风",
    en: "THIRTY KILOMETRES OF LAKE WIND",
    location: "石岩湖 · 陌上花公园",
    time: "15:10",
    image: "/gallery/shiyan-lake.jpg",
    caption: "没有便利店，没有咖啡，只有湖、田野，以及包里最后半瓶水。",
    aspect: "wide",
  },
  {
    id: "qianhai",
    routeId: "qianhai",
    title: "摩天轮亮灯以后",
    en: "AFTER THE WHEEL LIGHTS UP",
    location: "前海湾 · 欢乐港湾",
    time: "18:05",
    image: "/gallery/qianhai.jpg",
    caption: "桥下没有太阳，但风是暖的。六公里，刚好够把一天慢慢收尾。",
    aspect: "tall",
  },
  {
    id: "yantian",
    routeId: "yantian-hills",
    title: "半山，离云近一点",
    en: "HALFWAY TO THE CLOUDS",
    location: "盐田区 · 恩上公路",
    time: "09:15",
    image: "/gallery/yantian-hills.jpg",
    caption: "爬到第三个 S 弯的时候，港口、货轮和整座山突然一起出现在眼前。",
    aspect: "square",
  },
];

export const cyclingTips = [
  {
    no: "01",
    title: "出发前 3 分钟",
    text: "检查刹车、胎压与车灯；共享单车重点看座垫、链条和刹车。头盔扣好，手机开骑行导航并共享实时位置。",
  },
  {
    no: "02",
    title: "深圳天气与补给",
    text: "夏季尽量在 10 点前或 16 点后出发，带 500ml–1L 水与电解质；石岩湖、盐田半山补给少，必须提前备足。",
  },
  {
    no: "03",
    title: "绿道礼仪",
    text: "靠右骑行，超车提前给铃；行人和儿童优先。滨海栈道、木栈道、虹桥主桥按现场标识下车推行。",
  },
  {
    no: "04",
    title: "关于这份地图",
    text: "距离与耗时为主流公开攻略的参考值，非实时导航。公园预约、禁骑与开放时间以“深圳湾公园”等官方最新公告为准。",
  },
];
