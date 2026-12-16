/* Vercel Serverless Function：调用大模型生成名称
 * 环境变量（在 Vercel 项目 Settings → Environment Variables 中配置）：
 *   LLM_API_KEY  必填，模型服务的密钥
 *   LLM_BASE_URL 选填，默认 https://ark.cn-beijing.volces.com/api/v3（可换成任意 OpenAI 兼容地址）
 *   LLM_MODEL    选填，默认 doubao-seed-1-6-250615
 * 未配置密钥时自动退回到本地候选词，接口仍可正常返回，不会报错。
 */

const DEFAULT_BASE = 'https://ark.cn-beijing.volces.com/api/v3';
const DEFAULT_MODEL = 'doubao-seed-1-6-250615';

const STYLE_HINT = {
  简洁: '短小干净，2 到 5 个字，不用生僻字，不要标点',
  文艺: '有画面感，含蓄一点，可以带一点文学意味',
  活泼: '轻快口语，适合学生群体，可以带一点俏皮'
};

const FALLBACK = {
  简洁: ['轻序', '简记', '速办', '一行', '日清', '小办', '有序', '轻单', '即办', '清单助手'],
  文艺: ['拾光', '初见', '纸间', '微澜', '晚风', '墨舍', '雁字', '青简', '缓行', '小站'],
  活泼: ['打勾啦', '搞定鸭', '元气单', '冲冲', '小目标', '加把劲', '速速', '蹦蹦', '来一单', '加油']
};

function localFallback(keyword, style) {
  const words = FALLBACK[style] || FALLBACK['简洁'];
  const base = String(keyword || '').slice(0, 8);
  const out = [base + '助手', base + '小站', base + '清单'];
  for (const w of words) out.push(w);
  return Array.from(new Set(out.filter(Boolean))).slice(0, 10);
}

async function askModel(keyword, style) {
  const base = (process.env.LLM_BASE_URL || DEFAULT_BASE).replace(/\/$/, '');
  const model = process.env.LLM_MODEL || DEFAULT_MODEL;

  const prompt = [
    '你是起名助手。请围绕主题「' + keyword + '」，给出 10 个候选名称。',
    '风格要求：' + (STYLE_HINT[style] || STYLE_HINT['简洁']) + '。',
    '要求：名称互不重复，不要编号和解释，每行一个，只输出名称。'
  ].join('\n');

  const res = await fetch(base + '/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + process.env.LLM_API_KEY
    },
    body: JSON.stringify({
      model: model,
      temperature: 0.8,
      messages: [
        { role: 'system', content: '你是一个简洁的中文起名助手，只输出名称列表。' },
        { role: 'user', content: prompt }
      ]
    })
  });

  if (!res.ok) throw new Error('model http ' + res.status);

  const data = await res.json();
  const text = (data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '';

  const names = text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*[\d]+[.、)．]\s*/, '').replace(/^[-*·•]\s*/, '').trim())
    .filter((line) => line && line.length <= 20)
    .slice(0, 10);

  if (!names.length) throw new Error('empty model output');
  return names;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'method not allowed' });
    return;
  }

  let payload = req.body;
  if (typeof payload === 'string') {
    try { payload = JSON.parse(payload); } catch (e) { payload = {}; }
  }
  payload = payload || {};

  const keyword = String(payload.keyword || '').trim().slice(0, 30);
  const style = String(payload.style || '简洁');

  if (!keyword) {
    res.status(400).json({ error: 'keyword required' });
    return;
  }

  if (!process.env.LLM_API_KEY) {
    res.status(200).json({ names: localFallback(keyword, style), source: 'local' });
    return;
  }

  try {
    const names = await askModel(keyword, style);
    res.status(200).json({ names: names, source: 'ai' });
  } catch (err) {
    res.status(200).json({ names: localFallback(keyword, style), source: 'local' });
  }
};
