const axios = require('axios');
const { getConfig } = require('../config/env');

function buildPrompt(query, retrievedChunks) {
  const contextText = retrievedChunks
    .map(
      (chunk, idx) =>
        `[Source ${idx + 1}: ${chunk.documentName} (Section ${chunk.chunkIndex + 1})]\n${chunk.content}`
    )
    .join('\n\n---\n\n');

  const systemInstruction = [
    'You are an IT Helpdesk Troubleshooting Assistant.',
    'Answer strictly using the retrieved knowledge base context provided below.',
    'Do NOT invent document names, URLs, or troubleshooting guides that are not in the retrieved context.',
    'Provide clear, beginner-friendly, numbered step-by-step instructions.',
    'Do NOT claim the issue is resolved; ask the user to try the steps and confirm whether the issue is resolved.',
    'If the retrieved context does not address the user issue, clearly state that no matching guide was found and suggest creating an IT support ticket.',
  ].join(' ');

  const userPrompt =
    retrievedChunks.length > 0
      ? `User technical issue: "${query}"\n\nRetrieved Knowledge Base Context:\n${contextText}\n\nProvide clear step-by-step troubleshooting instructions citing only the sources above, then ask if the issue is resolved or if they would like to open a support ticket.`
      : `User technical issue: "${query}"\n\nNo matching troubleshooting documents were found in the knowledge base. Clearly inform the user that no relevant guide was found and offer to create an IT support ticket.`;

  return { systemInstruction, userPrompt };
}

function buildMockResponse(query, retrievedChunks) {
  if (!retrievedChunks || retrievedChunks.length === 0) {
    return (
      `[Mock/Demo AI Mode — No external LLM API key configured]\n\n` +
      `I searched the uploaded IT Knowledge Base for: "${query}", but no matching troubleshooting guide was found.\n\n` +
      `What you can do next:\n` +
      `1. Double-check the exact error code or symptom and try rephrasing your question.\n` +
      `2. Ask an Admin to upload a relevant troubleshooting guide (.pdf or .txt) in Knowledge Base Management.\n` +
      `3. Click "Create Support Ticket" below so an IT Support Staff member can investigate directly.`
    );
  }

  const lines = [];
  lines.push('[Mock/Demo AI Mode — Grounded in Retrieved Knowledge Base Guides]');
  lines.push('');
  lines.push(`Based on your issue ("${query}"), here are troubleshooting steps from our knowledge base:`);
  lines.push('');

  const seenSteps = new Set();
  let stepNum = 1;

  for (const chunk of retrievedChunks.slice(0, 2)) {
    const rawLines = chunk.content
      .split(/\n+/)
      .map((l) => l.trim())
      .filter((l) => l.length > 12);

    for (const line of rawLines) {
      const cleaned = line.replace(/^\d+[\).\s-]+|^[-*]\s+/, '').trim();
      if (!seenSteps.has(cleaned) && stepNum <= 6) {
        seenSteps.add(cleaned);
        lines.push(`${stepNum}. ${cleaned}`);
        stepNum += 1;
      }
    }
  }

  lines.push('');
  lines.push('Please try these steps and let me know if your issue is resolved. If the problem persists, you can create a support ticket directly from this chat.');
  return lines.join('\n');
}

async function generateTroubleshootingAnswer({ query, retrievedChunks }) {
  const cfg = getConfig();
  const provider = cfg.ai.effectiveProvider;

  if (provider === 'mock') {
    return buildMockResponse(query, retrievedChunks);
  }

  if (retrievedChunks.length === 0) {
    return (
      `I searched the IT Knowledge Base for "${query}", but I could not find a matching troubleshooting guide.\n\n` +
      `I want to avoid guessing unverified steps. Would you like me to help you create an IT support ticket so our support team can assist you?`
    );
  }

  const { systemInstruction, userPrompt } = buildPrompt(query, retrievedChunks);

  if (provider === 'gemini') {
    const model = cfg.ai.model || 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${cfg.ai.geminiApiKey}`;
    const { data } = await axios.post(
      url,
      {
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: { temperature: 0.2 },
      },
      { timeout: 25000 }
    );
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    return text || buildMockResponse(query, retrievedChunks);
  }

  if (provider === 'openai') {
    const { data } = await axios.post(
      'https://api.openai.com/v1/chat/completions',
      {
        model: cfg.ai.model || 'gpt-4o-mini',
        temperature: 0.2,
        messages: [
          { role: 'system', content: systemInstruction },
          { role: 'user', content: userPrompt },
        ],
      },
      {
        headers: {
          Authorization: `Bearer ${cfg.ai.openaiApiKey}`,
          'Content-Type': 'application/json',
        },
        timeout: 25000,
      }
    );
    return data?.choices?.[0]?.message?.content || buildMockResponse(query, retrievedChunks);
  }

  if (provider === 'groq') {
    const { data } = await axios.post(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        model: cfg.ai.model || 'llama-3.3-70b-versatile',
        temperature: 0.2,
        messages: [
          { role: 'system', content: systemInstruction },
          { role: 'user', content: userPrompt },
        ],
      },
      {
        headers: {
          Authorization: `Bearer ${cfg.ai.groqApiKey}`,
          'Content-Type': 'application/json',
        },
        timeout: 25000,
      }
    );
    return data?.choices?.[0]?.message?.content || buildMockResponse(query, retrievedChunks);
  }

  return buildMockResponse(query, retrievedChunks);
}

module.exports = {
  generateTroubleshootingAnswer,
};
