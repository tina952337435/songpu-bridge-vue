// 站点数据层：从结构化 JSON 读取，把原始数据映射成各页面需要的格式。
// 一个站一个文件夹：松浦 = @/data/songpu/；米市渡资料到手后照同样结构加 @/data/mishidu/ 并在此切换。
import stationData from '@/data/songpu/station.json'

export const station = stationData.station      // 测站基本信息
export const devices = stationData.devices      // 监测设备
export const crossSectionData = stationData.crossSection  // 大断面（下一步接入）

const h = stationData.historical

// ---- 工具函数 ----
function maxOf(list, key) {
    return list.reduce((best, cur) => {
        const v = cur[key]
        if (v == null) return best
        return !best || v > best[key] ? cur : best
    }, null)
}
function minOf(list, key) {
    return list.reduce((best, cur) => {
        const v = cur[key]
        if (v == null) return best
        return !best || v < best[key] ? cur : best
    }, null)
}
function avgOf(list, key) {
    const vals = list.map(e => e[key]).filter(v => v != null)
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null
}
// 日期补全："8/3" → "2023-8-3"；"2021/7/26 3:10" → "2021-7-26"
function dateStr(year, md) {
    if (md == null) return ''
    const s = String(md).trim()
    if (!s) return ''
    if (/^\d{4}/.test(s)) return s.replace(/\//g, '-').split(' ')[0]
    return `${year}-${s.replace(/\//g, '-').split(' ')[0]}`
}
function rd(v, n = 2) {
    return v == null ? '—' : String(parseFloat(Number(v).toFixed(n)))
}
// 从汇总表取"多年平均"等官方特征值（与资料原文一致，比逐年表重算更贴合）
function summaryValue(type, itemPrefix) {
    const row = h.summary.find(s => s.type === type && s.item.includes(itemPrefix))
    return row ? row.value : null
}

// ---- 水情特征（6 张卡，对应建设方案 4.4）----
const wlMax = maxOf(h.waterLevel, 'max')
const wlMin = minOf(h.waterLevel, 'min')
const flFlood = maxOf(h.flow, 'maxFlood')
const flEbb = maxOf(h.flow, 'maxEbb')
const prAnnual = maxOf(h.precipitation, 'annual')
const prDaily = maxOf(h.precipitation, 'maxDaily')
const pr1h = maxOf(h.precipitation, 'max1h')
const evDaily = maxOf(h.evaporation, 'maxDaily')
const wtMax = maxOf(h.waterTemperature, 'maxTemp')
const wtMin = minOf(h.waterTemperature, 'minTemp')

// 日期格式化成「yyyy年M月d日H时m分」；只有年份就只显示年
function cnDate(v) {
    if (v == null || v === '') return ''
    const str = String(v).trim()
    const full = str.match(/^(\d{4})[-/](\d{1,2})(?:[-/](\d{1,2}))?(?:[ T](\d{1,2}):(\d{1,2}))?/)
    if (!full) {
        const y = str.match(/^(\d{4})$/)
        return y ? `${y[1]}年` : str
    }
    const [, y, mo, d, hh, mi] = full
    let out = `${y}年${Number(mo)}月`
    if (d) out += `${Number(d)}日`
    if (hh != null) out += `${Number(hh)}时`
    if (mi != null) out += `${Number(mi)}分`
    return out
}

// 逐年表里的时间字段可能自带年份（2021/7/26 3:10），不够年份时才补
function withYear(year, t) {
    if (!t) return ''
    const str = String(t).trim()
    return /^\d{4}/.test(str) ? str : `${year}/${str}`
}

// 取逐年表里某字段的条数最多的前三（用于第二、第三大值）
function topN(list, key, n) {
    return [...list].filter(e => e[key] != null).sort((a, b) => b[key] - a[key]).slice(0, n)
}

const wlTop = topN(h.waterLevel, 'max', 3)
const prDayTop = topN(h.precipitation, 'maxDaily', 3)
const prHourTop = topN(h.precipitation, 'max1h', 3)

// 卡片条目统一成 { label, value, unit, time }
export const waterFeatures = [
    {
        title: '水位', icon: 'fa-tint', iconBox: 'bg-blue-100 dark:bg-blue-900/30', iconColor: 'text-primary dark:text-secondary',
        items: [
            { label: '历史最高潮位', value: wlMax.max, unit: 'm', time: cnDate(withYear(wlMax.year, wlMax.maxTime)) },
            { label: '第二高潮位', value: wlTop[1] ? wlTop[1].max : null, unit: 'm', time: wlTop[1] ? cnDate(withYear(wlTop[1].year, wlTop[1].maxTime)) : '' },
            { label: '第三高潮位', value: wlTop[2] ? wlTop[2].max : null, unit: 'm', time: wlTop[2] ? cnDate(withYear(wlTop[2].year, wlTop[2].maxTime)) : '' },
            { label: '历史最低潮位', value: wlMin.min, unit: 'm', time: cnDate(withYear(wlMin.year, wlMin.minTime)) },
            { label: '多年平均高潮位', value: rd(avgOf(h.waterLevel, 'avgHigh')), unit: 'm' }
        ]
    },
    {
        title: '流量', icon: 'fa-exchange', iconBox: 'bg-green-100 dark:bg-green-900/30', iconColor: 'text-success dark:text-green-400',
        items: [
            { label: '最大涨潮流量', value: flFlood.maxFlood, unit: 'm³/s', time: cnDate(withYear(flFlood.year, flFlood.maxFloodDate)) },
            { label: '最大落潮流量', value: flEbb.maxEbb, unit: 'm³/s', time: cnDate(withYear(flEbb.year, flEbb.maxEbbDate)) },
            { label: '涨潮最大断面流速', value: '0.90', unit: 'm/s' },
            { label: '落潮最大断面流速', value: '0.89', unit: 'm/s' },
            { label: '多年平均流量', value: summaryValue('流量', '多年平均'), unit: 'm³/s' }
        ]
    },
    {
        title: '降水', icon: 'fa-tint', iconBox: 'bg-purple-100 dark:bg-purple-900/30', iconColor: 'text-purple-600 dark:text-purple-400',
        items: [
            { label: '最大年降水量', value: prAnnual.annual, unit: 'mm', time: `${prAnnual.year}年` },
            { label: '最大日降水量', value: prDaily.maxDaily, unit: 'mm', time: `${prDaily.year}年` },
            { label: '第二大日降水量', value: prDayTop[1] ? prDayTop[1].maxDaily : null, unit: 'mm', time: prDayTop[1] ? `${prDayTop[1].year}年` : '' },
            { label: '最大1小时降水量', value: pr1h.max1h, unit: 'mm', time: `${pr1h.year}年` },
            { label: '多年平均年降水量', value: summaryValue('降水', '多年平均'), unit: 'mm' }
        ]
    },
    {
        title: '蒸发', icon: 'fa-sun-o', iconBox: 'bg-yellow-100 dark:bg-yellow-900/30', iconColor: 'text-warning dark:text-yellow-400',
        items: [
            { label: '多年平均年蒸发量', value: summaryValue('蒸发', '多年平均'), unit: 'mm' },
            { label: '最大年蒸发量', value: summaryValue('蒸发', '最大年'), unit: 'mm', time: '2025年' },
            { label: '最小年蒸发量', value: summaryValue('蒸发', '最小年'), unit: 'mm', time: '2023年' },
            { label: '最大日蒸发量', value: evDaily.maxDaily, unit: 'mm', time: `${evDaily.year}年` }
        ]
    },
    {
        title: '水温', icon: 'fa-thermometer-half', iconBox: 'bg-indigo-100 dark:bg-indigo-900/30', iconColor: 'text-indigo-600 dark:text-indigo-400',
        items: [
            { label: '历史最高日均水温', value: wtMax.maxTemp, unit: '℃', time: cnDate(withYear(wtMax.year, wtMax.maxTempDate)) },
            { label: '历史最低日均水温', value: wtMin.minTemp, unit: '℃', time: cnDate(withYear(wtMin.year, wtMin.minTempTime)) },
            { label: '多年平均水温', value: avgOf(h.waterTemperature, 'avgTemp').toFixed(1), unit: '℃' }
        ]
    }
]

// ---- 首页简介（首页）----
export const homeIntro = {
    title: '松浦大桥站简介',
    // 沿用原来的配图
    image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=Songpu%20Bridge%20hydrological%20station%20panoramic%20view%2C%20aerial%20photograph%2C%20professional%20quality%2C%20clear%20details&image_size=landscape_16_9',
    imageAlt: '松浦大桥水文站全貌',
    paragraphs: [
        { label: '建站背景', text: '1989年设立（原名黄浦江大桥水文站），1990年1月正式观测，1995年1月更名为松浦大桥水文站' },
        { label: '站级资质', text: '国家基本水文站、2012年获批国家重要水文站、2019年从流域报汛站升级为中央报汛站' },
        { label: '核心职能', text: '太湖流域黄浦江干流控制断面潮流量长期监测，为流域防洪调度、水资源评价提供数据依据' }
    ],
    // 图上压的几条关键信息
    highlights: [
        { label: '测站编码', value: station.code },
        { label: '设站年份', value: station.establishedYear },
        { label: '距河口', value: '73.5km' }
    ]
}

// ---- 管理制度（管理制度页）----
// 客户资料里 6 份制度文件，已统一转成 PDF 放到 public/docs/，浏览器可直接内嵌预览
const BASE_URL = import.meta.env.BASE_URL
export const managementDocs = [
    { name: '测站任务书', desc: '测验任务与要求', file: `${BASE_URL}docs/task-book.pdf` },
    { name: '测站测报方案', desc: '观测项目与执行要求', file: `${BASE_URL}docs/monitoring-plan.pdf` },
    { name: '超标洪水测报预案', desc: '超标准洪水测报组织与措施', file: `${BASE_URL}docs/flood-plan.pdf` },
    { name: '超标洪水测报预案（测流断面）', desc: '测流断面专项预案', file: `${BASE_URL}docs/flood-plan-section.pdf` },
    { name: '技术档案', desc: '测站考证与设施设备档案', file: `${BASE_URL}docs/technical-archive.pdf` },
    { name: '水文测站管理制度汇编', desc: '各项管理制度汇编', file: `${BASE_URL}docs/rules-compilation.pdf` }
]

// ---- 文化建设（文化建设页）----
const CULTURE = `${BASE_URL}images/culture`
// 行业活动照片（带标题）
export const cultureActivity = [
    { img: `${CULTURE}/activity/activity-01.jpg`, title: '亚太水文会议参观' },
    { img: `${CULTURE}/activity/activity-02.jpg`, title: '朝鲜代表参观' },
    { img: `${CULTURE}/activity/activity-03.jpg`, title: '水利学会参观' },
    { img: `${CULTURE}/activity/activity-04.jpg`, title: '政府开放月活动' },
    { img: `${CULTURE}/activity/activity-05.jpg`, title: '华东师范大学参观' },
    { img: `${CULTURE}/activity/activity-06.jpg`, title: '华东师范大学参观' },
    { img: `${CULTURE}/activity/activity-07.jpg`, title: '华东师范大学参观' },
    { img: `${CULTURE}/activity/activity-08.jpg`, title: '华东师范大学参观' }
]
// 人才培养照片（带标题）
export const cultureTraining = [
    { img: `${CULTURE}/training/training-01.jpg`, title: '师徒带教活动签约仪式' },
    { img: `${CULTURE}/training/training-02.jpg`, title: '师徒带教活动签约仪式' },
    { img: `${CULTURE}/training/training-03.jpg`, title: '师徒带教活动签约仪式' },
    { img: `${CULTURE}/training/training-04.jpg`, title: '师徒带教活动签约仪式' },
    { img: `${CULTURE}/training/training-05.jpg`, title: '人才培养活动' },
    { img: `${CULTURE}/training/training-06.jpg`, title: '人才培养活动' },
    { img: `${CULTURE}/training/training-07.jpg`, title: '全国水利行业职业技能竞赛' },
    { img: `${CULTURE}/training/training-08.jpg`, title: '全国水利行业职业技能竞赛' }
]
// 历史图集照片：行业活动 + 人才培养（带标题），单画廊轮播展示
export const galleryPhotos = [...cultureActivity, ...cultureTraining]

// 荣誉墙：牌匾/证书照片 + 荣誉名称，顺序按《松浦荣誉汇总2025.doc》文档流逐一对应。
// 前 11 项为集体荣誉（有照片），中间 3 项奖杯奖状无照片（纯文字卡），后 4 项为个人荣誉。
export const honorItems = [
    { img: `${CULTURE}/honor/honor-01.jpg`, name: '防洪抗险先进集体', type: '集体' },
    { img: `${CULTURE}/honor/honor-02.jpg`, name: '上海市模范集体', type: '集体' },
    { img: `${CULTURE}/honor/honor-03.jpg`, name: '全国文明水文站', type: '集体' },
    { img: `${CULTURE}/honor/honor-04.jpg`, name: '先进集体', type: '集体' },
    { img: `${CULTURE}/honor/honor-05.jpg`, name: '安康杯 优秀班组', type: '集体' },
    { img: `${CULTURE}/honor/honor-06.jpg`, name: '重大工程立功竞赛优秀集体', type: '集体' },
    { img: `${CULTURE}/honor/honor-07.jpg`, name: '全国先进报讯站', type: '集体' },
    { img: `${CULTURE}/honor/honor-08.jpg`, name: '上海市团队创先特色班组', type: '集体' },
    { img: `${CULTURE}/honor/honor-09.jpg`, name: '先进基层党组织', type: '集体' },
    { img: `${CULTURE}/honor/honor-10.jpg`, name: '“治水管海先锋”示范服务点', type: '集体' },
    { img: `${CULTURE}/honor/honor-11.jpg`, name: '水务局先进集体', type: '集体' },
    { img: null, name: '上海市重点工程实事立功竞赛优秀团队奖杯', type: '集体' },
    { img: null, name: '上海市重点工程实事立功竞赛优秀团队奖状', type: '集体' },
    { img: null, name: '上海市水务局重点工程实事立功竞赛优秀集体奖状', type: '集体' },
    { img: `${CULTURE}/honor/honor-12.jpg`, name: '戚浩强 · 上海市青年岗位能手', type: '个人' },
    { img: `${CULTURE}/honor/honor-13.jpg`, name: '席颜凯 · 全国竞赛14名', type: '个人' },
    { img: `${CULTURE}/honor/honor-14.jpg`, name: '席颜凯 · 竞赛优秀个人', type: '个人' },
    { img: `${CULTURE}/honor/honor-15.jpg`, name: '陈利晶 · 身边匠人', type: '个人' }
]

// 发展历程时间轴（取自《上海市水文测站大事记-松浦大桥》）
export const timeline = [
    { year: '1989年1月', text: '设立黄浦江大桥水文站，隶属上海市水文总站', side: 'left' },
    { year: '1990年1月', text: '正式观测，开展水位、流量、降水量、蒸发量、水温监测', side: 'right' },
    { year: '1995年1月', text: '更名为松浦大桥水文站', side: 'left' },
    { year: '1997年', text: '编码水位计、翻斗式雨量计投入使用，实现自动观测', side: 'right' },
    { year: '2005年', text: '采用走航式 ADCP 施测断面流量', side: 'left' },
    { year: '2006年4月', text: '采用 HADCP 连续自动观测流量', side: 'right' },
    { year: '2012年', text: '获批国家重要水文站', side: 'left' },
    { year: '2017年8月', text: '增加墒情监测', side: 'right' },
    { year: '2018年8月', text: '增加地下水监测', side: 'left' },
    { year: '2019年', text: '升级为中央报汛站，日平均流量实现自动报汛', side: 'right' },
    { year: '2023年', text: '增加氯化物监测，自动蒸发采集系统投入使用', side: 'left' },
    { year: '2024年4月', text: '增加浊度在线监测', side: 'right' }
]

// ---- 测站基本信息一览表（测站信息页）----
export const stationOverview = [
    { key: '测站名称', value: station.name },
    { key: '测站类别', value: station.category },
    { key: '设站年份', value: station.establishedYear },
    { key: '流域水系', value: `${station.basin}·${station.waterSystem}` },
    { key: '河名', value: station.river },
    { key: '站类', value: station.stationClasses.join('、') },
    { key: '测站编码', value: station.code },
    { key: '地理位置', value: station.address },
    { key: '经纬度', value: `${station.longitude}，${station.latitude}` },
    { key: '观测项目', value: station.monitoringItems.join('、') },
    { key: '高程基面', value: station.datum },
    { key: '管理机构', value: station.managementUnit },
    { key: '测验河段特征', value: station.riverSection },
    { key: '主要功能作用', value: station.intro }
]

// ---- 监测设备清单（测站信息页）----
// 资料里暂无设备实拍照片，先用项目类型的占位图标
const ITEM_ICONS = {
    '水位': '/images/equipment-water-level.svg',
    '降水': '/images/equipment-rainfall.svg',
    '流量': '/images/equipment-flow.svg',
    '水温': '/images/equipment-water-level.svg',
    '蒸发': '/images/equipment-evaporation.svg',
    '水质': '/images/equipment-quality.svg'
}
export const equipment = devices.map(d => ({
    img: ITEM_ICONS[d.item] || '/images/equipment-water-level.svg',
    name: d.name,
    specs: [
        `项目：${d.item}`,
        d.device ? `设备：${d.device}` : '',
        `型号：${d.model}`,
        `精度：${d.precision}`,
        `量程：${d.range}`
    ].filter(Boolean)
}))

// ---- 大断面图（测站信息页第 3 屏）----
// 原始 Excel 是多列排版，抽取时按行读取，测点未按起点距排序，这里按距离从小到大重排
const sectionPoints = [...crossSectionData.points].sort((a, b) => a.distance - b.distance)
export const crossSectionChart = {
    distances: sectionPoints.map(p => p.distance),
    elevations: sectionPoints.map(p => p.elevation),
    UPZ: crossSectionData.waterLevelAtSurvey,  // 测时水位
    sectionName: crossSectionData.sectionName,
    surveyDate: crossSectionData.surveyDate
}
