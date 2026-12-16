# 任务管理与AI起名助手

低代码开发实践 · 结项作品（项目5）。一个页面里做两件事：记待办任务、让 AI 起名字。

## 功能

- 任务管理：添加、勾选完成、单条删除、清除已完成，底部显示总数与完成数
- 本地保存：任务写入浏览器 localStorage，刷新后仍在
- AI 起名：输入主题关键词，选择「简洁 / 文艺 / 活泼」，生成 10 个候选名称，一键复制
- 响应式：手机端输入框与按钮改为上下排列

## 技术构成

| 部分 | 内容 |
| --- | --- |
| 页面 | 原生 HTML + CSS + JavaScript，无构建步骤 |
| 起名接口 | `api/name.js`（Vercel Serverless Function，调用 OpenAI 兼容的大模型接口） |
| 部署 | Vercel，静态文件 + Serverless Function |
| 数据 | 浏览器 localStorage（暂未接入账号体系） |

## 本地运行

直接双击 `index.html` 即可使用，此时起名走内置候选词，不调用接口。

需要联调接口时：

```bash
npm i -g vercel
vercel dev
```

## 部署到 Vercel

```bash
vercel --prod
```

部署后在项目 Settings → Environment Variables 中配置（不配置也能用，会退回内置候选词）：

| 变量 | 说明 |
| --- | --- |
| `LLM_API_KEY` | 大模型接口密钥，必填才走 AI 生成 |
| `LLM_BASE_URL` | 接口地址，默认 `https://ark.cn-beijing.volces.com/api/v3` |
| `LLM_MODEL` | 模型名，默认 `doubao-seed-1-6-250615` |

## 目录

```
lowcode-app/
├── index.html        页面结构（顶部切换 + 任务区 + 起名区）
├── css/style.css     样式与手机端适配
├── js/app.js         任务增删改查、本地存储、起名请求
├── api/name.js       起名接口（含无密钥时的兜底）
├── package.json
└── vercel.json
```

## 已知不足

- 没有登录，换设备打开看不到原有任务
- 起名结果不能收藏
- 手机端正文字号偏小

## 说明

页面由 AI 助手根据描述生成，作者负责提出要求、选择方案、试用反馈与部署。仓库内不含任何密钥，密钥只在 Vercel 环境变量中配置。
