export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    const { jd, resume, mode, prompts } = req.body || {};

    if (!jd) {
      return res.status(400).json({ error: "缺少岗位JD" });
    }

    if (!prompts || !prompts.jdPrompt || !prompts.scorePrompt || !prompts.optimizePrompt) {
      return res.status(400).json({ error: "缺少Prompt配置" });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: "服务端未配置 GEMINI_API_KEY" });
    }

    async function runPrompt(promptText, userContent) {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `${promptText}\n\n${userContent}`,
                  },
                ],
              },
            ],
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.error?.message || "Gemini API 请求失败");
      }

      return data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") || "";
    }

    const result = {
      jdAnalysis: "",
      resumeScore: "",
      resumeOptimize: "",
    };

    if (mode === "jd" || mode === "all") {
      result.jdAnalysis = await runPrompt(
        prompts.jdPrompt,
        `以下是岗位JD原文：\n${jd}`
      );
    }

    if (mode === "all" && resume) {
      result.resumeScore = await runPrompt(
        prompts.scorePrompt,
        `以下是岗位JD原文：\n${jd}\n\n以下是用户简历原文：\n${resume}`
      );

      result.resumeOptimize = await runPrompt(
        prompts.optimizePrompt,
        `以下是岗位JD原文：\n${jd}\n\n以下是用户简历原文：\n${resume}`
      );
    }

    return res.status(200).json(result);
  } catch (error) {
    console.error("Gemini API error:", error);
    return res.status(500).json({
      error: "分析失败，请稍后重试",
      detail: error.message,
    });
  }
}