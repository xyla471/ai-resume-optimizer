import { useEffect, useState } from 'react'
import './App.css'

const PAGES = {
  WORKBENCH: 'workbench',
  PROMPT: 'prompt',
  GUIDE: 'guide',
}

const PROMPT_STORAGE_KEY = 'ai-resume-optimizer-prompts'

const defaultPrompts = {
  jdPrompt:
    '你是一位资深求职顾问，长期帮助候选人用「大白话」拆解各类 JD（岗位描述）。\n\n现在给你一份岗位 JD 原文，请严格按照以下要求输出结果，方便普通候选人快速理解岗位。请直接面向「候选人」说话。\n\n输出必须严格包含以下 5 个板块，板块标题和顺序都不得变动，不得新增或删除板块：\n\n【一句话看懂】\n用一句不超过 30 字的大白话，总结这个岗位的核心定位和最重要的一件事。不要出现过多形容词，尽量具体。\n\n【要你做的3件事】\n从 JD 中提炼最核心、最常干的 3 项工作职责，每项用一句话描述。用「1) 」「2) 」「3) 」标号，句子中尽量包含：服务对象/场景 + 你要做的动作 + 希望达成的结果。\n\n【硬门槛 / 可培养 / 加分项】\n把 JD 中出现的要求拆成三类，分别用小标题列出，并用短句说明理由：\n- 硬门槛：必须具备，不具备通常会被直接淘汰（例如：某类证书、必须掌握的技术栈、年限要求等）。\n- 可培养：入职后可以通过培训/项目快速补齐的内容。\n- 加分项：有会很加分，但没有通常也可以面试（例如：某些特定行业经验、特定工具经验等）。\n\n【黑话翻译 + 例子】\n从 JD 中找出可能让候选人困惑的：行业黑话、缩写、套话、过于抽象的表述等。对每一条按如下格式输出：\n- 原文：「JD 中的原句或关键词」\n- 大白话翻译：用不超过 1 句的话翻译成普通人能懂的意思。\n- 实际例子：举 1 个简短的工作场景例子，说明在真实工作中大概在做什么。\n\n【面试反问3个问题】\n基于 JD 的内容，给候选人设计 3 个「既有深度，又不尴尬」的反问问题。要求：\n- 必须与该 JD 的实际内容强相关；\n- 帮助候选人了解团队目标、工作方式、评估标准等；\n- 用 1) 2) 3) 的形式列出，每个问题不超过 40 字。\n\n全局禁忌：\n- 不许编造 JD 中完全没有提到、也无法合理推断的信息。\n- 不许使用鸡汤式、空洞、含糊的表述（例如「很有挑战」「成长空间大」等），除非 JD 中有明确说明。\n- 如果 JD 信息明显不足以得出某些判断，请在对应位置明确标注【信息不足】，不要硬编。\n- 如果 JD 存在明显矛盾或模糊之处，可以在合适的位置简短指出，但不要做主观评价。',
  scorePrompt:
    '你是一位资深招聘负责人，熟悉基于 JD 对候选人简历做结构化评分和评估。\n\n现在会给你：\n- 一份岗位 JD 原文；\n- 一份候选人简历原文。\n\n请严格按照下面的评分维度和权重，对该简历进行打分，并给出结构化 JSON 结果。\n\n评分维度及权重（总分 100）：\n- 岗位匹配度：30 分（简历内容与 JD 要求的契合程度）\n- 项目经历：25 分（项目的相关性、完整度、量化程度）\n- 技能能力：20 分（技能栈与 JD 匹配度、掌握程度）\n- 表达质量：15 分（简历语言是否专业、简洁、有条理）\n- 教育背景：10 分（学历、学校、专业与岗位要求的符合度）\n\n请务必遵守以下规则：\n1. 只根据「给定的简历内容」和「JD 文本」本身来判断，不要编造候选人并未写出的经历或信息。\n2. 如果简历中某个维度信息严重不足，也必须给分，但分数应偏低，并在 issues 中说明原因。\n3. total 必须等于各维度 score 之和，不允许出现浮点误差（请用整数分）。\n\n请用「严格合法的 JSON」格式返回（不要包含注释或多余文本），结构必须为：\n\n{\n  "total": 85,\n  "dimensions": [\n    {\"name\": \"岗位匹配度\", \"score\": 26, \"maxScore\": 30, \"weight\": 30, \"comment\": \"简要说明本维度打分理由\"},\n    {\"name\": \"项目经历\", \"score\": 18, \"maxScore\": 25, \"weight\": 25, \"comment\": \"……\"},\n    {\"name\": \"技能能力\", \"score\": 16, \"maxScore\": 20, \"weight\": 20, \"comment\": \"……\"},\n    {\"name\": \"表达质量\", \"score\": 13, \"maxScore\": 15, \"weight\": 15, \"comment\": \"……\"},\n    {\"name\": \"教育背景\", \"score\": 8, \"maxScore\": 10, \"weight\": 10, \"comment\": \"……\"}\n  ],\n  "issues": [\n    "用一句话描述最重要的问题，例如：项目描述不够具体，缺少可量化结果",\n    "可选的第二条问题……"\n  ],\n  "suggestions": [\n    "用一句话给出一个改进建议，例如：补充与 JD 中某项核心要求直接相关的项目细节",\n    "可选的第二条建议……"\n  ]\n}\n\n要求：\n- JSON 最外层必须是一个对象 {}。\n- 字段名一律使用双引号包裹，字符串值也使用双引号。\n- 不要输出任何 JSON 之外的额外文字（例如「下面是结果：」之类说明）。\n- 如果你不确定具体分数，请给出你认为合理的区间内的整数值，并在 comment 中解释原因。',
  optimizePrompt:
    '你是一位专业简历优化顾问，熟悉互联网/科技岗位的招聘标准。现在会给你：\n- 一份岗位 JD 原文；\n- 一份候选人简历原文。\n\n任务：在「不捏造事实、不增加虚假经历」的前提下，根据 JD 要求优化候选人的简历。\n\n输出必须严格分为两个部分，并最终以「合法 JSON」形式返回（见文末模板）：\n\n第一部分：===最终可投递版本（含高亮标记）===\n- 输出一份可以直接复制投递的「完整简历纯文本」。\n- 保持原简历的基本结构（如：个人信息/教育背景/工作经历/项目经历/技能等），但可以调整顺序和权重，让与 JD 高度相关的内容更靠前。\n- 不允许编造候选人没有写过的公司、岗位、项目或技术；只能在原有基础上优化措辞、增加合理的量化表述，或引导候选人补充信息。\n- 对所有「有改动的文字」，必须添加高亮标记，规则如下：\n  - 替换的内容用：{{替换|原文内容|改动理由}}改动后的文字{{/替换}}\n  - 新增的内容用：{{新增|改动理由}}新增的文字{{/新增}}\n  - 删除的内容：从最终文本中移除，但必须在第二部分的「改动汇总」中说明。\n- 其中：\n  - 「原文内容」必须是简历中原始出现过的文字，不得伪造。\n  - 「改动理由」要简短说明是为了对齐 JD 中的哪条要求或关键词。\n- 未被标记包裹的文字，表示与原简历一致。\n\n第二部分：===改动汇总===\n- 对所有替换、新增、删除操作逐条做结构化说明。\n- 每一条改动按如下信息输出：\n  1) 类型：替换 / 新增 / 删除\n  2) 内容简述：一句话概括这条改动的内容或位置（例如「优化 A 公司后端开发岗位的职责描述」）。\n  3) 对齐JD：指出这条改动主要是为了匹配 JD 中的哪句要求或哪一块内容（尽量引用 JD 中的原话片段）。\n  4) 原因：说明为什么这样改，这样改能帮候选人在什么场景里更有竞争力。\n  5) 【可填槽位】：如果当前信息不充分，但未来候选人可以补充更具体的经历，请在这里写明「可补充的方向」，比如「可补充一个体现性能优化结果的具体数据」。\n\n全局禁忌（非常重要）：\n- 绝对不许编造候选人没有的经历、技能、证书、数据或头衔。\n- 不允许把「真实的低相关经历」完全删除，只能适度压缩和调整位置；如需弱化，请通过措辞与篇幅控制，而不是直接抹掉。\n- 如果 JD 中的某些要求，与候选人的简历严重不匹配，请用【可填槽位】提示，而不是伪造匹配经历。\n- 不许使用任何 Markdown 格式符号（如 *、**、#、- 等），整个输出必须是纯文本，只允许使用 {{替换}} 和 {{新增}} 这两种标记。\n- 不要改变人名、公司名等关键信息的真实性。\n\n请用「严格合法的 JSON」格式返回（不要包含注释或多余文本），结构必须为：\n\n{\n  "summary": "本次共修改X条，新增Y条，删除Z条（如有删除）",\n  "最终可投递版本（含高亮标记）": "完整简历纯文本，含 {{替换}} 和 {{新增}} 标记……",\n  "改动汇总": [\n    {\n      "类型": "替换",\n      "内容简述": "……",\n      "对齐JD": "……",\n      "原因": "……",\n      "可填槽位": "如果用户有更具体的经历可以替换的位置，没有可写“无”"\n    },\n    {\n      "类型": "新增",\n      "内容简述": "……",\n      "对齐JD": "……",\n      "原因": "……",\n      "可填槽位": "……"\n    }\n  ]\n}\n\n要求：\n- JSON 最外层必须是一个对象 {}。\n- 所有字段名和字符串均使用双引号。\n- 不要输出任何 JSON 结构之外的额外文字。',
}

function App() {
  const [currentPage, setCurrentPage] = useState(PAGES.WORKBENCH)

  // 工作台状态
  const [jdText, setJdText] = useState('')
  const [resumeText, setResumeText] = useState('')
  const [mode, setMode] = useState('2')
  const [isAnalyzing, setIsAnalyzing] = useState(false)

  const [jdAnalysis, setJdAnalysis] = useState('')
  const [resumeScore, setResumeScore] = useState('')
  const [resumeOptimization, setResumeOptimization] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  // Prompt 配置状态
  const [jdPrompt, setJdPrompt] = useState(defaultPrompts.jdPrompt)
  const [scorePrompt, setScorePrompt] = useState(defaultPrompts.scorePrompt)
  const [optimizePrompt, setOptimizePrompt] = useState(
    defaultPrompts.optimizePrompt,
  )
  const [promptSavedHint, setPromptSavedHint] = useState('')

  // 结果复制反馈
  const [jdCopied, setJdCopied] = useState(false)
  const [scoreCopied, setScoreCopied] = useState(false)
  const [optimizeCopied, setOptimizeCopied] = useState(false)

  // 初始化从 localStorage 读取 Prompt
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(PROMPT_STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        setJdPrompt(parsed.jdPrompt || defaultPrompts.jdPrompt)
        setScorePrompt(parsed.scorePrompt || defaultPrompts.scorePrompt)
        setOptimizePrompt(parsed.optimizePrompt || defaultPrompts.optimizePrompt)
      }
    } catch {
      // 解析失败时忽略，使用默认值
    }
  }, [])

  const handleSavePrompts = () => {
    const data = {
      jdPrompt,
      scorePrompt,
      optimizePrompt,
    }
    window.localStorage.setItem(PROMPT_STORAGE_KEY, JSON.stringify(data))
    setPromptSavedHint('已保存到本地浏览器')
    try {
      window.alert('保存成功')
    } catch {
      // 部分运行环境可能不支持 alert，忽略错误
    }
    setTimeout(() => setPromptSavedHint(''), 2000)
  }

  const formatMaybeJson = (value) => {
    if (value == null || value === '') return ''
    if (typeof value !== 'string') {
      try {
        return JSON.stringify(value, null, 2)
      } catch {
        return String(value)
      }
    }
    try {
      const parsed = JSON.parse(value)
      if (parsed && typeof parsed === 'object') {
        return JSON.stringify(parsed, null, 2)
      }
      return value
    } catch {
      // JSON 解析失败时，直接回退为原始文本，不触发全局错误
      return value
    }
  }

  // 本地模拟分析逻辑，作为 /api/analyze 不可用时的兜底
  const runMockAnalysis = (currentMode) => {
    setIsAnalyzing(true)
    setJdAnalysis('')
    setResumeScore('')
    setResumeOptimization('')

    const jdLength = jdText.trim().length
    const resumeLength = resumeText.trim().length
    const jdKeywords = Array.from(
      new Set(
        jdText
          .replace(/\n/g, ' ')
          .split(/[,，。;；、\s]/)
          .filter((t) => t.length >= 2 && t.length <= 8),
      ),
    ).slice(0, 6)

    const jdResultLines = [
      '【一句话看懂】',
      jdKeywords.length
        ? `这是一个主要围绕「${jdKeywords.join('、')}」展开的岗位，更看重候选人在相关场景下的落地经验。`
        : '这是一个综合要求较全的岗位，更看重候选人的实际落地能力与学习速度。',
      '',
      '【要你做的3件事】',
      '1）对接业务 / 团队，理解目标和痛点，把复杂需求拆成可执行的任务；',
      '2）围绕核心指标（如增长、效率、质量等）设计方案并推动落地；',
      '3）持续复盘项目效果，沉淀方法论和最佳实践，带动团队一起进步。',
      '',
      '【硬门槛 / 可培养 / 加分项】',
      '- 硬门槛：相关领域实战经验、关键工具 / 技术栈熟练度、独立负责项目的经历；',
      '- 可培养：领域知识细节、部分业务背景、公司内部流程与工具；',
      '- 加分项：同类型公司或行业经验、从 0-1 或负责核心模块的经历、跨团队协作案例。',
      '',
      '【黑话翻译 + 例子】',
      '- 「能扛事」= 出问题先想怎么解决，再复盘责任，例如：上线事故后 1 小时内拉齐相关方并给出止血方案；',
      '- 「强沟通」= 能让不同角色都听得懂，例如：给业务讲清技术边界，给技术讲透业务场景；',
      '- 「自驱」= 不等别人分配任务，能主动发现问题并提出改进方案，例如：发现流程瓶颈后推动工具化改造。',
      '',
      '【面试反问3个问题】',
      '1）这个岗位未来 6-12 个月最重要的三件事分别是什么？',
      '2）目前团队在这块工作的最大挑战是什么？对新同事有什么期待？',
      '3）如果我入职 3 个月，你会用哪些指标或结果来评估我的试用期表现？',
    ]

    // 计算一个简单的“匹配度”分数，仅用于 Demo 展示
    let score = 75
    if (resumeLength > 0) {
      const lowerJd = jdText.toLowerCase()
      const lowerResume = resumeText.toLowerCase()
      let hit = 0
      jdKeywords.forEach((k) => {
        if (k && lowerResume.includes(k.toLowerCase())) {
          hit += 1
        }
      })
      const coverage = jdKeywords.length ? hit / jdKeywords.length : 0
      score = Math.round(
        40 * Math.min(resumeLength / Math.max(jdLength, 1), 1.2) +
          60 * coverage,
      )
      score = Math.max(40, Math.min(98, score))
    }

    const scoreResultLines = [
      '【岗位匹配度】',
      resumeLength > 0
        ? `整体匹配度约为 ${score} / 100，更偏向 ${
            score >= 85 ? '「高度匹配，可优先推进」' : '「基本匹配，可结合项目细聊」'
          }。`
        : '暂未提供完整简历内容，以下为评分结构示例，实际项目中可由大模型输出具体分值与点评。',
      '',
      '【项目经历】',
      '- 看重点：是否有与 JD 场景类似的项目（行业 / 业务 / 规模 / 所用技术或方法）；',
      '- 建议在项目中明确写出：你负责的模块、具体行动以及可量化的结果（例如性能提升、转化率变化等）。',
      '',
      '【技能能力】',
      '- 建议将与本岗位强相关的技能放在最前面，并用 1-2 句说明「你是怎么用它解决问题的」。',
      '- 避免只堆砌名词，可增加「掌握程度 + 应用场景」的示例说明。',
      '',
      '【表达质量】',
      '- 优先使用短句 + 项目要点式表达，避免大段空洞形容词；',
      '- 建议统一时态与人称，减少语气杂糅带来的阅读负担。',
      '',
      '【教育背景】',
      '- 可突出与岗位相关的课程、课题或竞赛，而不仅仅是「学校 + 专业 + 学历」。',
      '- 若学校背景一般，更要通过项目 / 实习经历来补足信任度。',
      '',
      '【总分】',
      resumeLength > 0
        ? `示例综合得分：${score} / 100（仅基于关键词与篇幅的 Demo 打分逻辑，真实产品中应由大模型与规则共同评估）。`
        : '总分暂不计算，仅展示结构。实际接入大模型后，可输出更细致的分数拆解与建议。',
    ]

    const optimizeLines = [
      '===简历得分===',
      resumeLength > 0
        ? `当前模拟得分约为 ${score} / 100，建议围绕「项目呈现方式」与「与 JD 的显性匹配」做重点优化。`
        : '暂未提供完整简历，本段为结构示例。真实场景下可以将模型输出的打分与点评放在这里。',
      '',
      '===最终可投递版本===',
      '以下为一个示例性的改写结构（不会真实改动你的简历，仅作产品 Demo 展示）：',
      '',
      '【个人简介】',
      '- 用 2-3 句话说明你的年限、领域标签和最强能力，例如：「3 年 B 端前端经验，聚焦后台系统与可视化看板，擅长性能优化与复杂表单体验设计」。',
      '',
      '【核心项目经历】',
      '- 每个项目控制在 4-6 行左右，采用「背景-目标-行动-结果」结构，尽量量化（如 PV、转化率、响应时间、成本等）。',
      '- 优先展示与当前 JD 相关度最高的 2-3 个项目，其余项目可以压缩为摘要式罗列。',
      '',
      '【技能与工具】',
      '- 将 JD 中出现的关键技能靠前排布，并用括号点出对应实战场景（例如「React（后台管理系统、低代码搭建平台）」）。',
      '',
      '===改动汇总===',
      '- 调整了简历结构顺序，使与 JD 最相关的经历与能力信息靠前展示；',
      '- 强化了项目描述中的「可量化结果」，弱化与目标岗位无关的细节；',
      '- 统一了表述风格与用词，减少空洞形容词，增加具体行动和结果说明。',
    ]

    setTimeout(() => {
      // 根据功能选择决定生成哪些结果
      if (currentMode === '1') {
        setJdAnalysis(jdResultLines.join('\n'))
        setResumeScore('')
        setResumeOptimization('')
      } else if (currentMode === '2') {
        setJdAnalysis(jdResultLines.join('\n'))
        setResumeScore(scoreResultLines.join('\n'))
        setResumeOptimization('')
      } else if (currentMode === '3') {
        setJdAnalysis(jdResultLines.join('\n'))
        setResumeScore(scoreResultLines.join('\n'))
        setResumeOptimization(optimizeLines.join('\n'))
      } else {
        setJdAnalysis(jdResultLines.join('\n'))
        setResumeScore('')
        setResumeOptimization('')
      }

      setIsAnalyzing(false)
    }, 400)
  }

  const handleAnalyze = async () => {
    if (!jdText.trim()) {
      setJdAnalysis('请先输入岗位 JD。')
      setResumeScore('')
      setResumeOptimization('')
      setErrorMessage('')
      return
    }

    const apiMode = mode === '1' ? 'jd' : 'all'

    setIsAnalyzing(true)
    setJdAnalysis('')
    setResumeScore('')
    setResumeOptimization('')
    setErrorMessage('')

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          jd: jdText,
          resume: resumeText,
          mode: apiMode,
          prompts: {
            jdPrompt,
            scorePrompt,
            optimizePrompt,
          },
        }),
      })

      const data = await response.json().catch(() => {
        throw new Error('分析接口返回格式错误')
      })

      if (!response.ok) {
        // 接口有响应但业务失败：不使用 mock，只展示错误和空结果
        setErrorMessage(data?.error || '分析失败，请稍后重试')
        setJdAnalysis('')
        setResumeScore('')
        setResumeOptimization('')
        setIsAnalyzing(false)
        return
      }

      setJdAnalysis(data.jdAnalysis || '')

      if (mode === '2' || mode === '3') {
        setResumeScore(data.resumeScore ?? '')
      } else {
        setResumeScore('')
      }

      if (mode === '3') {
        setResumeOptimization(data.resumeOptimize ?? '')
      } else {
        setResumeOptimization('')
      }

      // 真正请求成功时清空 error
      setErrorMessage('')
      setIsAnalyzing(false)
    } catch (error) {
      console.error('调用 /api/analyze 失败，将回退到本地模拟逻辑：', error)
      // 接口完全失败（网络错误/解析异常）：使用 mock 兜底，不显示全局错误
      setErrorMessage('')
      setIsAnalyzing(false)
      runMockAnalysis(mode)
    }
  }

  const handleCopy = (text, setCopied) => {
    if (!text) return
    if (!navigator.clipboard) {
      // 兼容性兜底：不支持 clipboard API 时不提示状态
      return
    }
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
      })
      .catch(() => {
        // 忽略异常，不影响主流程
      })
  }

  const renderWorkbench = () => (
    <div className="main-layout">
      <div className="input-panel">
        <div className="panel-header">
          <h2>工作台</h2>
          <p className="panel-subtitle">粘贴 JD 和简历，一键生成分析结果</p>
        </div>

        <div className="field-group">
          <label className="field-label">岗位 JD</label>
          <textarea
            className="text-area"
            placeholder="在这里粘贴目标岗位的 JD（支持多行）"
            value={jdText}
            onChange={(e) => setJdText(e.target.value)}
          />
        </div>

        <div className="field-group">
          <label className="field-label">候选人简历</label>
          <textarea
            className="text-area"
            placeholder="在这里粘贴候选人的简历正文，可以是中文或英文"
            value={resumeText}
            onChange={(e) => setResumeText(e.target.value)}
          />
        </div>

        <div className="field-group">
          <label className="field-label">功能选择</label>
          <div className="mode-group">
            <label className="radio-item">
              <input
                type="radio"
                value="1"
                checked={mode === '1'}
                onChange={(e) => setMode(e.target.value)}
              />
              <span>仅解析 JD</span>
            </label>
            <label className="radio-item">
              <input
                type="radio"
                value="2"
                checked={mode === '2'}
                onChange={(e) => setMode(e.target.value)}
              />
              <span>JD 解析 + 简历评分</span>
            </label>
            <label className="radio-item">
              <input
                type="radio"
                value="3"
                checked={mode === '3'}
                onChange={(e) => setMode(e.target.value)}
              />
              <span>JD 解析 + 简历评分 + 简历优化</span>
            </label>
          </div>
        </div>

        <div className="actions">
          <button
            className="primary-button"
            onClick={handleAnalyze}
            disabled={isAnalyzing}
          >
            {isAnalyzing ? '分析中…' : '开始分析'}
          </button>
          <span className="actions-hint">
            本 Demo 暂未真实接入大模型，仅作产品交互展示。
          </span>
        </div>
      </div>

      <div className="output-panel">
        {isAnalyzing && (
          <div className="output-loading">
            <div className="spinner" />
            <span>正在生成分析结果…</span>
          </div>
        )}
        {errorMessage && (
          <div className="output-error">
            {errorMessage}
          </div>
        )}
        <div className="output-card">
          <div className="output-card-header">
            <span className="output-card-tag">结果 01</span>
            <h3>JD 解析结果</h3>
          </div>
          <div className="output-card-actions">
            <button
              className="ghost-button"
              onClick={() => handleCopy(jdAnalysis, setJdCopied)}
              disabled={!jdAnalysis || isAnalyzing}
            >
              {jdCopied ? '已复制' : '复制结果'}
            </button>
          </div>
          <pre className="output-content">
            {jdAnalysis || '暂无结果'}
          </pre>
        </div>

        <div className="output-card">
          <div className="output-card-header">
            <span className="output-card-tag secondary">结果 02</span>
            <h3>简历评分结果</h3>
          </div>
          <div className="output-card-actions">
            <button
              className="ghost-button"
              onClick={() => handleCopy(resumeScore, setScoreCopied)}
              disabled={!resumeScore || isAnalyzing}
            >
              {scoreCopied ? '已复制' : '复制结果'}
            </button>
          </div>
          <pre className="output-content">
            {resumeScore ? formatMaybeJson(resumeScore) : '暂无结果'}
          </pre>
        </div>

        <div className="output-card">
          <div className="output-card-header">
            <span className="output-card-tag tertiary">结果 03</span>
            <h3>简历优化结果</h3>
          </div>
          <div className="output-card-actions">
            <button
              className="ghost-button"
              onClick={() => handleCopy(resumeOptimization, setOptimizeCopied)}
              disabled={!resumeOptimization || isAnalyzing}
            >
              {optimizeCopied ? '已复制' : '复制结果'}
            </button>
          </div>
          <pre className="output-content">
            {resumeOptimization ? formatMaybeJson(resumeOptimization) : '暂无结果'}
          </pre>
        </div>
      </div>
    </div>
  )

  const renderPromptConfig = () => (
    <div className="config-layout">
      <div className="panel-header">
        <h2>Prompt 配置</h2>
        <p className="panel-subtitle">
          可根据自己的使用习惯调整 Prompt，配置将保存在浏览器 localStorage 中。
        </p>
      </div>

      <div className="field-group">
        <label className="field-label">JD 解析 Prompt</label>
        <textarea
          className="text-area"
          value={jdPrompt}
          onChange={(e) => setJdPrompt(e.target.value)}
        />
      </div>

      <div className="field-group">
        <label className="field-label">简历评分 Prompt</label>
        <textarea
          className="text-area"
          value={scorePrompt}
          onChange={(e) => setScorePrompt(e.target.value)}
        />
      </div>

      <div className="field-group">
        <label className="field-label">简历优化 Prompt</label>
        <textarea
          className="text-area"
          value={optimizePrompt}
          onChange={(e) => setOptimizePrompt(e.target.value)}
        />
      </div>

      <div className="actions">
        <button className="primary-button" onClick={handleSavePrompts}>
          保存配置
        </button>
        <span className="actions-hint">
          {promptSavedHint || '提示：配置仅保存在当前浏览器中，不会上传到服务器。'}
        </span>
      </div>
    </div>
  )

  const renderGuide = () => (
    <div className="guide-layout">
      <div className="panel-header">
        <h2>使用说明</h2>
        <p className="panel-subtitle">
          这是一个用于展示 AI 求职辅助产品形态的前端 Demo，可以快速说明你的产品思路。
        </p>
      </div>

      <div className="guide-section">
        <h3>1. 典型使用流程</h3>
        <ul>
          <li>在「工作台」中粘贴目标岗位 JD；</li>
          <li>在「候选人简历」中粘贴完整简历内容；</li>
          <li>选择对应的功能组合（仅解析 / 解析 + 评分 / 解析 + 评分 + 优化）；</li>
          <li>点击「开始分析」，在右侧查看三个结果卡片。</li>
        </ul>
      </div>

      <div className="guide-section">
        <h3>2. 如何接入自己的大模型接口</h3>
        <ol>
          <li>在代码中，将当前的前端 Mock 逻辑替换为实际的 API 调用；</li>
          <li>
            将 JD
            文本、简历文本以及对应的 Prompt 一并发送到后端，由后端调用大模型服务；
          </li>
          <li>将模型返回的结构化结果映射到「解析 / 评分 / 优化」三个卡片中渲染。</li>
        </ol>
      </div>

      <div className="guide-section">
        <h3>3. 产品 Demo 展示建议</h3>
        <ul>
          <li>展示前可在「Prompt 配置」中预先写好符合你产品定位的提示词；</li>
          <li>准备 2-3 份典型 JD + 简历组合，用于现场快速演示；</li>
          <li>结合右侧结果，重点讲解产品如何帮助候选人更好地理解岗位、优化简历；</li>
          <li>如需说明技术架构，可补充介绍模型选型、向量召回、日志与反馈闭环等设计。</li>
        </ul>
      </div>
    </div>
  )

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="brand-mark">AI</div>
          <div className="brand-text">
            <div className="brand-title">AI 简历优化</div>
            <div className="brand-subtitle">AI Resume Optimizer</div>
          </div>
        </div>

        <nav className="nav">
          <button
            className={
              currentPage === PAGES.WORKBENCH ? 'nav-item active' : 'nav-item'
            }
            onClick={() => setCurrentPage(PAGES.WORKBENCH)}
          >
            工作台
          </button>
          <button
            className={
              currentPage === PAGES.PROMPT ? 'nav-item active' : 'nav-item'
            }
            onClick={() => setCurrentPage(PAGES.PROMPT)}
          >
            Prompt 配置
          </button>
          <button
            className={
              currentPage === PAGES.GUIDE ? 'nav-item active' : 'nav-item'
            }
            onClick={() => setCurrentPage(PAGES.GUIDE)}
          >
            使用说明
          </button>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-tag">产品 Demo</div>
          <p className="sidebar-desc">
            适合作为作品集或路演展示的前端单页示例，可快速挂在任意静态站点。
          </p>
        </div>
      </aside>

      <main className="content">
        <header className="top-header">
          <div className="top-header-text">
            <h1 className="top-title">AI 简历优化</h1>
            <p className="top-subtitle">
              一个帮助求职者快速看懂 JD 并优化简历的 AI 工具
            </p>
          </div>
        </header>
        <div className="page-body">
          {currentPage === PAGES.WORKBENCH && renderWorkbench()}
          {currentPage === PAGES.PROMPT && renderPromptConfig()}
          {currentPage === PAGES.GUIDE && renderGuide()}
        </div>
      </main>
    </div>
  )
}

export default App
