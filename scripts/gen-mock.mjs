/**
 * Deterministic mock generator for the intel items workbench page.
 * All publishers, policies, regions and people below are invented for the demo;
 * nothing here comes from a real institution or a real person.
 *
 * The demo clock is fixed to 2026-12-01 (see src/lib/clock.ts) so that deadline
 * countdowns and screenshots stay reproducible. Run `npm run gen:mock` to rebuild
 * mock/items.json; the committed JSON is the single source for every tab count.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const TODAY = '2026-12-01';
const SEED = 2258;

function mulberry32(seed) {
  let a = seed;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rnd = mulberry32(SEED);
const pick = (list) => list[Math.floor(rnd() * list.length)];
const between = (min, max) => min + Math.floor(rnd() * (max - min + 1));

function addDays(iso, days) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const PUBLISHERS = [
  '云杉产业研究院',
  '青禾市企业发展服务中心',
  '南岭园区管委会',
  '澄江行业协会联合会',
  '白鹭湾政策服务工作站',
  '雁栖县域经济研究中心',
];

const SOURCES = ['政策发布平台', '行业协会', '政府公报', '园区通知'];
const POLICY_TYPES = ['产业扶持', '税收优惠', '人才引进', '园区租金', '金融支持', '绿色低碳'];
const INDUSTRIES = ['智能制造', '生物医药', '数字商贸', '现代农业', '新能源', '文化创意'];
const REGIONS = {
  国家: ['全国'],
  省: ['江东省', '岭南省'],
  市: ['青禾市', '澄江市', '南岭市'],
  园区: ['白鹭湾园区', '雁栖园区', '澜川园区'],
};
const REGION_LEVELS = Object.keys(REGIONS);
const FAILED_STEPS = ['正文抽取', '字段补全', '去重合并', '会员匹配'];

const CURRENT_USER = { id: 'u-1001', name: '分析员·岚' };
const OTHER_USERS = [
  { id: 'u-1002', name: '分析员·岑' },
  { id: 'u-1003', name: '分析员·沐' },
  { id: 'u-1004', name: '分析员·岩' },
];

// status -> { count, deadlines, claim plan, discard reasons }
const PLAN = [
  {
    status: 'pending_check',
    count: 9,
    deadlines: [7, 8, 5, 12, 3, 9, 2, 18, 25],
    claims: [
      { index: 0, user: OTHER_USERS[0] },
      { index: 2, user: CURRENT_USER },
      { index: 4, user: OTHER_USERS[1] },
      { index: 6, user: OTHER_USERS[2] },
    ],
  },
  { status: 'pending_approve', count: 5, deadlines: [10, 6, 14, 30, 4], claims: [{ index: 1, user: OTHER_USERS[1] }] },
  { status: 'approved', count: 4, deadlines: [20, 11, 40, 7], claims: [] },
  {
    status: 'published',
    count: 26,
    deadlines: [15, 22, 35, 45, 8, 60, 18, 26, 90, 12, 33, 55, 6, 44, 70, 21, 29, 38, 50, 65, 9, 24, 31, 42, 58, 77],
    claims: [],
  },
  { status: 'expired', count: 3, deadlines: [-3, -8, -20], claims: [] },
  { status: 'failed', count: 4, deadlines: [6, 13, 9, 21], claims: [] },
  {
    status: 'discarded',
    count: 6,
    deadlines: [5, 9, 12, 3, 16, 28],
    claims: [],
    // Only legal DiscardReason values: the unknown-code fallback is covered by a constructed test case.
    discardReasons: ['no_original_link', 'host_mismatch', 'not_article', 'paywalled', 'no_original_link', 'source_rotated'],
  },
];

const items = [];
let seq = 0;
for (const plan of PLAN) {
  for (let i = 0; i < plan.count; i += 1) {
    seq += 1;
    const status = plan.status;
    const policyType = POLICY_TYPES[(seq + i) % POLICY_TYPES.length];
    const industry = INDUSTRIES[(seq * 2 + i) % INDUSTRIES.length];
    const regionLevel = REGION_LEVELS[(seq + i) % REGION_LEVELS.length];
    const regionName = pick(REGIONS[regionLevel]);
    const publisher = PUBLISHERS[(seq + i) % PUBLISHERS.length];
    const pubDay = -between(2, 60);
    const deadline = addDays(TODAY, plan.deadlines[i]);
    const claim = plan.claims.find((c) => c.index === i);
    const highRelevance = (seq + i) % 3 === 0;
    const batch = ((seq + i) % 4) + 1;
    const title = `关于组织${regionName}${industry}企业申报${policyType}专项（2026 年第 ${batch} 批）的通知`;
    const summary =
      `${publisher}发布${policyType}专项申报通知，面向${regionName}${industry}领域会员企业；` +
      `申报截止 ${deadline}，需提交近两年经营情况与研发投入材料，` +
      `涉及匹配会员 ${((seq * 37) % 900) + 12} 家。`;

    items.push({
      id: `itm-2258-${String(seq).padStart(4, '0')}`,
      title,
      summary,
      publisher,
      source: SOURCES[(seq + i) % SOURCES.length],
      pubDate: addDays(TODAY, pubDay),
      policyType,
      industry,
      regionLevel,
      regionName,
      deadline,
      matchedMembers: between(40, 2400),
      highRelevance,
      status,
      claimedBy: claim ? claim.user : null,
      failedStep: status === 'failed' ? FAILED_STEPS[i % FAILED_STEPS.length] : null,
      discardReason: status === 'discarded' ? plan.discardReasons[i] : null,
      rerunCount: 0,
    });
  }
}

const outDir = path.resolve('mock');
await mkdir(outDir, { recursive: true });
await writeFile(path.join(outDir, 'items.json'), JSON.stringify(items, null, 2) + '\n', 'utf8');

const counts = {};
for (const item of items) counts[item.status] = (counts[item.status] ?? 0) + 1;
console.log('WROTE mock/items.json total=' + items.length);
console.log('COUNTS ' + JSON.stringify(counts));
