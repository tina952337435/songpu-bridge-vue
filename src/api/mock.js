/**
 * 静态 mock 数据 —— 全部取自原 demo 的硬编码内容
 * 未来接后端时，将这里替换为 api 调用，数据字段结构保持不变即可
 */

// 首页快速入口按钮
export const homeButtons = [
    { module: 'station-info', label: '测站信息', icon: 'fa-info-circle', bg: 'bg-blue-100', darkBg: 'dark:bg-blue-900/30', color: 'text-primary dark:text-secondary' },
    { module: 'realtime-monitoring', label: '实时监测', icon: 'fa-tachometer', bg: 'bg-green-100', darkBg: 'dark:bg-green-900/30', color: 'text-success dark:text-green-400' },
    { module: 'water-features', label: '水情特征', icon: 'fa-bar-chart', bg: 'bg-yellow-100', darkBg: 'dark:bg-yellow-900/30', color: 'text-warning dark:text-yellow-400' },
    { module: 'upstream-water', label: '上游水情', icon: 'fa-arrow-up', bg: 'bg-purple-100', darkBg: 'dark:bg-purple-900/30', color: 'text-purple-600 dark:text-purple-400' },
    { module: 'management', label: '管理制度', icon: 'fa-file-text', bg: 'bg-red-100', darkBg: 'dark:bg-red-900/30', color: 'text-danger dark:text-red-400' },
    { module: 'culture', label: '文化建设', icon: 'fa-star', bg: 'bg-indigo-100', darkBg: 'dark:bg-indigo-900/30', color: 'text-indigo-600 dark:text-indigo-400' }
]

// 测站基本信息一览表
export const stationOverview = [
    { key: '测站名称', value: '松浦大桥' },
    { key: '测站级别', value: '国家重要水文站' },
    { key: '建站时间', value: '1985年' },
    { key: '测站地址', value: '上海市松江区叶榭镇团结村' },
    { key: '观测项目', value: '流量、水位、降水量、蒸发量、水温、水质' },
    { key: '管理机构', value: '上海市水文总站' },
    { key: '测验河段特征', value: '测验河段基本顺直，河槽为单式河槽，两岸为直立式钢筋混凝土护岸。' },
    // 原 demo 该单元格内含 <br/>；这里用 \n 表示，渲染时按 pre-line 换行
    // （若不换行，「内容」列的最大内容宽度变大，会把「项目」列挤窄，导致整表每行换行、页面变高）
    { key: '主要功能作用', value: '掌握黄浦江干流水情变化，掌握黄浦江河流特性及水文规律，为太湖流域防洪调度、\n水文情报提供基本资料。为上海地区水资源管理、城市运维管理、国民经济建设提供基础支撑。' },
    { key: '主要任务', value: '为太湖流域防洪调度、水文情报提供基本资料。为上海地区水资源管理、城市运维管理、国民经济建设提供基础支撑。' }
]

// 监测设备信息
export const equipment = [
    { img: '/images/equipment-water-level.svg', name: '水位计', specs: ['型号：HOBO U20', '精度：±0.5cm', '测量范围：0-10m'] },
    { img: '/images/equipment-flow.svg', name: '流量计', specs: ['型号：ADCP', '精度：±1%', '测量范围：0.1-5m/s'] },
    { img: '/images/equipment-rainfall.svg', name: '雨量计', specs: ['型号：翻斗式雨量计', '精度：±4%', '测量范围：0-4mm/min'] },
    { img: '/images/equipment-quality.svg', name: '水质监测仪', specs: ['型号：多参数水质监测仪', '监测参数：pH、溶解氧、浊度等', '精度：±2%'] },
    { img: '/images/equipment-evaporation.svg', name: '蒸发监测设备', specs: ['型号：E-601B型蒸发器', '精度：±0.1mm', '测量范围：0-100mm'] },
    { img: '/images/equipment-wind.svg', name: '风速风向监测设备', specs: ['型号：EC-9S型风速风向仪', '风速精度：±0.5m/s', '风向精度：±3°'] }
]

// 大断面图数据
export const crossSection = {
    distances: [-11.4, -8.3, -4.3, 0, 1.9, 2.8, 7.1, 7.2, 7.6, 7.7, 7.8, 11.1, 13.8, 16.9, 19.7, 23.1, 27.4, 30.3, 32.1, 34.1, 36.1, 38.2, 40.3, 42.3, 44.9, 47.6, 50.4, 53.6, 56.8, 59.9, 63.1, 66.2, 69.1, 72.2, 74.1, 77, 80.3, 83.3, 85, 87.9, 90.9, 93.9, 96.8, 99.8, 101.5, 104.3, 107.2, 109.8, 112.2, 114.3, 116.3, 118.8, 121.1, 123.6, 125.4, 128.9, 130.8, 132.4, 135.4, 138.5, 139, 139.01, 139.2, 139.4, 139.7, 141.4, 144.1, 146.2, 146.9, 148.6, 152.3, 154.2, 159.2, 162],
    elevations: [2.97, 5.19, 5.18, 5.26, 4.15, 4.03, 3.97, 4.17, 4.17, 2.98, 1.92, 1.75, 1.65, 1.54, 1.45, 1.43, 0.27, -1, -2.07, -2.89, -3.72, -4.05, -4.33, -4.41, -4.5, -4.62, -4.74, -4.81, -4.92, -5, -5.08, -5.2, -4.82, -4.61, -4.61, -4.79, -4.81, -4.71, -4.69, -4.42, -4.3, -4.82, -4.92, -4.87, -4.92, -4.74, -4.54, -4.52, -4.56, -4.35, -4.37, -4.09, -3.15, -2.51, -2.12, -0.78, -0.03, 0.21, 1.13, 1.83, 1.93, 2.98, 4.14, 4.15, 4.06, 4.27, 4.66, 5.1, 5.11, 5.18, 5.13, 5.14, 4.55, 3.64],
    // 水位（原始高程）：预报 2.45、警戒 3.20、保证 3.80
    UPZ: 2.45,
    WRZ: 3.20,
    GRZ: 3.80
}

// 大断面测点数据表（暂时隐藏，结构保留）
export const crossSectionTable = [
    { distance: 0, bed: '4.50', depth: '—', velocity: '0.20' },
    { distance: 20, bed: '1.50', depth: '0.95', velocity: '0.50' },
    { distance: 40, bed: '-2.00', depth: '4.45', velocity: '1.00' },
    { distance: 60, bed: '-6.00', depth: '8.45', velocity: '1.40' },
    { distance: 80, bed: '-8.00', depth: '10.45', velocity: '1.60' },
    { distance: 100, bed: '-8.00', depth: '10.45', velocity: '1.70' },
    { distance: 120, bed: '-8.00', depth: '10.45', velocity: '1.75' },
    { distance: 140, bed: '-8.00', depth: '10.45', velocity: '1.80' },
    { distance: 160, bed: '-8.00', depth: '10.45', velocity: '1.80' },
    { distance: 180, bed: '-8.00', depth: '10.45', velocity: '1.75' },
    { distance: 200, bed: '-8.00', depth: '10.45', velocity: '1.70' },
    { distance: 220, bed: '-8.00', depth: '10.45', velocity: '1.60' },
    { distance: 240, bed: '-8.00', depth: '10.45', velocity: '1.40' },
    { distance: 260, bed: '-6.00', depth: '8.45', velocity: '1.00' },
    { distance: 280, bed: '-2.00', depth: '4.45', velocity: '0.60' },
    { distance: 300, bed: '1.50', depth: '0.95', velocity: '0.30' },
    { distance: 320, bed: '4.50', depth: '—', velocity: '0.10' }
]

// 实时监测：5 个标注点 + 数据面板
// 标注点挂在 720° 全景上，用 yaw（水平角）/pitch（俯仰角）定位，负 pitch 表示在视平线以下
// dir: 'left' 让文字牌挂到旗杆左边，默认挂右边；蒸发和雨量挨得近，蒸发挂左侧才不挡住雨量的杆
export const realtimeMonitors = [
    { type: '水位', name: '水位监测', value: '2.85', unit: 'm', icon: 'fa-tint', color: '#ef4444', yaw: 111.8, pitch: -69.6 },
    { type: '雨量', name: '雨量监测', value: '0', unit: 'mm', icon: 'fa-tint', color: '#3b82f6', yaw: 101.3, pitch: -62.7 },
    { type: '流量', name: '流量监测', value: '1250', unit: 'm³/s', icon: 'fa-exchange', color: '#22c55e', yaw: 85.9, pitch: -71.2 },
    { type: '水质', name: '水质监测', value: 'Ⅲ类', unit: '', icon: 'fa-tint', color: '#a855f7', yaw: 111.8, pitch: -65.4 },
    { type: '蒸发', name: '蒸发监测', value: '2.5', unit: 'mm', icon: 'fa-sun-o', color: '#eab308', yaw: 99.4, pitch: -62.9, dir: 'left' }
]

// 水情特征（6 张卡）
export const waterFeatures = [
    { title: '水位', icon: 'fa-tint', iconBox: 'bg-blue-100 dark:bg-blue-900/30', iconColor: 'text-primary dark:text-secondary', items: ['历史最高水位：5.23 m (2013-10-08)', '历史最低水位：0.87 m (2011-02-15)', '多年平均水位：2.45 m'] },
    { title: '流量', icon: 'fa-exchange', iconBox: 'bg-green-100 dark:bg-green-900/30', iconColor: 'text-success dark:text-green-400', items: ['历史最大涨潮流量：3250 m³/s (2013-10-08)', '历史最大落潮流量：2890 m³/s (2013-10-08)', '多年平均净泄量：1850 m³/s'] },
    { title: '降水', icon: 'fa-tint', iconBox: 'bg-purple-100 dark:bg-purple-900/30', iconColor: 'text-purple-600 dark:text-purple-400', items: ['历史最大年降水量：1850 mm (2013年)', '历史最大日降水量：285 mm (2013-10-08)', '历史最大小时降水量：85 mm (2013-10-08)', '多年平均年降水量：1150 mm'] },
    { title: '蒸发', icon: 'fa-sun-o', iconBox: 'bg-yellow-100 dark:bg-yellow-900/30', iconColor: 'text-warning dark:text-yellow-400', items: ['多年平均年蒸发量：850 mm', '历史最大日蒸发量：15 mm (2013-10-08)'] },
    { title: '水温', icon: 'fa-thermometer-half', iconBox: 'bg-indigo-100 dark:bg-indigo-900/30', iconColor: 'text-indigo-600 dark:text-indigo-400', items: ['历史最高日均水温：32.5 ℃ (2018-07-25)', '历史最低日均水温：2.1 ℃ (2016-01-23)'] },
    { title: '水质', icon: 'fa-tint', iconBox: 'bg-green-100 dark:bg-green-900/30', iconColor: 'text-success dark:text-green-400', items: ['水质类别：优Ⅲ类', '主要指标：溶解氧、氨氮、总磷等均符合Ⅲ类标准'] }
]

// 近 3 年上游来水比例
export const waterProportion = [
    { name: '太浦河', value: 45, color: '#0AB6F4' },
    { name: '拦路港', value: 35, color: '#91D465' },
    { name: '泖河', value: 20, color: '#FBBA08' }
]

// 管理制度列表（第 3 项为当前高亮）
export const managementList = [
    { name: '测站任务书', active: false },
    { name: '测报方案', active: false },
    { name: '超标洪水应急监测方案', active: true },
    { name: '上墙的3个制度', active: false },
    { name: '省界断面水文监测方案', active: false },
    { name: '省界断面水文监测方案', active: false },
    { name: '省界断面水文监测方案', active: false },
    { name: '省界断面水文监测方案', active: false }
]

// 历史图集
export const galleryImages = [
    '/images/内部/1.jpg', '/images/内部/2.jpg', '/images/内部/3.jpg', '/images/内部/4.jpg',
    '/images/内部/5.jpg', '/images/内部/6.jpg', '/images/内部/7.jpg', '/images/内部/8.jpg',
    '/images/内部/9.jpg', '/images/内部/10.jpg', '/images/内部/11.jpg'
]

// 历史发展历程时间轴（side: left/right 决定左右交错布局）
export const timeline = [
    { year: '1985年', text: '松浦大桥水文站设立', side: 'left' },
    { year: '1989年1月', text: '正式开始观测', side: 'right' },
    { year: '2012年', text: '获批国家重要水文站', side: 'left' },
    { year: '2019年', text: '升级为国家报汛站', side: 'right' },
    { year: '2026年', text: '数字展示系统建成', side: 'left' }
]
