import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { aiApi } from '../services/api';

const QUICK_PROMPTS = [
  'My laptop is not connecting to Wi-Fi.',
  'My system is running slowly.',
  'Printer is not responding.',
  'I cannot log in to my system.',
  'My computer shows a blue screen error.',
];

export default function AiAssistantPage() {
  const navigate = useNavigate();
  const [aiConfig, setAiConfig] = useState(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hello! I am your AI IT Helpdesk Assistant. Describe your technical issue below, and I will search our Knowledge Base troubleshooting guides to provide step-by-step instructions.',
      references: [],
      showResolutionPrompt: false,
    },
  ]);

  const bottomRef = useRef(null);

  useEffect(() => {
    aiApi
      .getConfig()
      .then((res) => setAiConfig(res.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendQuery = async (queryText) => {
    const clean = queryText.trim();
    if (!clean || sending) return;

    const userMsg = { id: `u-${Date.now()}`, role: 'user', text: clean };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const { data } = await aiApi.chat(clean);
      const assistantMsg = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        query: data.query,
        text: data.answer,
        references: data.references || [],
        hasRelevantGuide: data.hasRelevantGuide,
        showResolutionPrompt: true,
        resolutionStatus: null,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text:
            err.response?.data?.message ||
            'Sorry, I could not reach the troubleshooting service right now. You can still create a support ticket directly.',
          references: [],
          showResolutionPrompt: true,
          query: clean,
          resolutionStatus: null,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendQuery(input);
  };

  const markResolved = (msgId) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, resolutionStatus: 'resolved' } : m))
    );
  };

  const openTicketFromChat = (msg) => {
    navigate('/tickets/new', {
      state: {
        title: (msg.query || 'IT Support Request').slice(0, 120),
        description: `Issue reported in AI Troubleshooter:\n${msg.query || ''}\n\nAI steps tried but issue remains unresolved.`,
      },
    });
  };

  return (
    <Layout title="AI Troubleshooting Assistant">
      <div className="max-w-4xl mx-auto flex flex-col h-[calc(100vh-8.5rem)] bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* AI Mode Status Banner */}
        <div className="px-5 py-3 bg-navy-900 text-white flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                aiConfig?.mode === 'live' ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            <span className="font-semibold">
              {aiConfig?.mode === 'live'
                ? `Live AI Mode (${aiConfig.provider} • ${aiConfig.model})`
                : 'Mock / Demo AI Mode (Knowledge-Base RAG Active — Add API key in backend/.env for live LLM)'}
            </span>
          </div>
          {aiConfig && (
            <span className="text-slate-300">
              Vector Store: <strong>{aiConfig.vectorStore}</strong>
            </span>
          )}
        </div>

        {/* Quick Example Chips */}
        <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-2 overflow-x-auto">
          <span className="text-xs font-semibold text-slate-500 whitespace-nowrap">Try:</span>
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => sendQuery(prompt)}
              disabled={sending}
              className="text-xs px-3 py-1.5 rounded-full bg-white border border-slate-300 hover:border-blue-500 hover:text-blue-700 text-slate-700 whitespace-nowrap transition-colors"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Chat Messages */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-slate-50/40">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-sm ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white rounded-br-sm'
                    : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                }`}
              >
                <div className="whitespace-pre-line leading-relaxed">{msg.text}</div>

                {/* Retrieved Knowledge Base Source References */}
                {msg.references && msg.references.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <div className="text-xs font-bold uppercase tracking-wider text-navy-900 mb-2">
                      Referenced Troubleshooting Guides
                    </div>
                    <div className="space-y-2">
                      {msg.references.map((ref, idx) => (
                        <div
                          key={`${msg.id}-ref-${idx}`}
                          className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs"
                        >
                          <div className="flex items-center justify-between font-semibold text-blue-700">
                            <span>{ref.documentName}</span>
                            <span className="text-[11px] text-slate-500">
                              Match: {Math.round((ref.relevanceScore || 0) * 100)}%
                            </span>
                          </div>
                          <p className="text-slate-600 mt-1 line-clamp-2">{ref.excerpt}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Resolution Check */}
                {msg.showResolutionPrompt && (
                  <div className="mt-4 pt-3 border-t border-slate-100">
                    {msg.resolutionStatus === 'resolved' ? (
                      <div className="text-xs font-semibold text-emerald-700">
                        Glad to hear your issue is resolved! Let me know if you need anything else.
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-medium text-slate-600 mr-1">
                          Did this resolve your issue?
                        </span>
                        <button
                          type="button"
                          onClick={() => markResolved(msg.id)}
                          className="px-3 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold"
                        >
                          Yes, Resolved
                        </button>
                        <button
                          type="button"
                          onClick={() => openTicketFromChat(msg)}
                          className="px-3 py-1 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold"
                        >
                          No, Create Support Ticket
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex justify-start">
              <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-500 flex items-center gap-2">
                <span className="w-4 h-4 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
                Searching knowledge base &amp; preparing troubleshooting steps...
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="p-4 bg-white border-t border-slate-200 flex gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Describe your IT problem (e.g., My laptop cannot connect to Wi-Fi)..."
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold transition-colors"
          >
            Send
          </button>
        </form>
      </div>
    </Layout>
  );
}
