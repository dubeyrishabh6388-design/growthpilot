import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import {
  X,
  Send,
  Bot,
  Trash2,
  Minimize2,
  Maximize2,
  Copy,
  Check,
  ArrowUpRight,
  Loader2,
} from 'lucide-react';
import { api } from '../services/apiClient';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  quickSuggestions?: string[];
}

export const FloatingChatbot: React.FC<{isOpen:boolean; setIsOpen:(value:boolean)=>void}> = ({isOpen,setIsOpen}) => {

  const [isMaximized, setIsMaximized] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const location = useLocation();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Initial welcome message in clean normal text (no asterisks, no badges, no weird symbols)
  const initialGreeting: Message = {
    id: 'welcome-1',
    role: 'assistant',
    content:
      'Hello! I am GrowthPilot AI, your marketing and SEO assistant. I can help analyze your website performance, track competitors, review search rankings, and execute campaigns. What would you like to explore today?',
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    quickSuggestions: [
      'How is my website SEO health?',
      'Who are my top competitors?',
      'What are the organic traffic trends?',
      'Suggest actions to improve rankings',
    ],
  };

  const [messages, setMessages] = useState<Message[]>([initialGreeting]);

  // Scroll to bottom on new messages
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, loading]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen]);

  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend || input).trim();
    if (!query || loading) return;

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInput('');
    setLoading(true);

    try {
      const historyPayload = messages.slice(-8).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await api.aiChat(
        query,
        historyPayload,
        location.pathname
      );

      // Clean response of any asterisks or badges
      const botMsg: Message = {
        id: `bot-${Date.now()}`,
        role: 'assistant',
        content: res.reply || 'Analysis completed.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        quickSuggestions: res.quickSuggestions && res.quickSuggestions.length > 0 ? res.quickSuggestions : undefined,
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch {
      const errorMsg: Message = {
        id: `bot-err-${Date.now()}`,
        role: 'assistant',
        content: 'I encountered an issue connecting to the engine. Please try asking again.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        quickSuggestions: [
          'How is my website SEO health?',
          'Who are my top competitors?',
        ],
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleClearChat = () => {
    setMessages([initialGreeting]);
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Clean normal text renderer: strips all asterisks, markdown symbols, and badges
  const renderCleanContent = (rawText: string) => {
    // 1. Remove markdown bold/italic asterisks: **text** -> text, *text* -> text
    const cleanText = rawText
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/`{1,3}(.*?)`{1,3}/g, '$1')
      .replace(/^[*\-]\s+/gm, '• ')
      .trim();

    const lines = cleanText.split('\n');

    return (
      <div className="space-y-1.5 text-xs sm:text-sm leading-relaxed text-slate-100 font-normal">
        {lines.map((line, idx) => {
          const trimmed = line.trim();
          if (!trimmed) return <div key={idx} className="h-1" />;

          // Clean bullet point line
          if (trimmed.startsWith('•')) {
            return (
              <div key={idx} className="flex items-start gap-2 pl-1 my-0.5">
                <span className="text-orange-400 font-bold shrink-0 mt-0.5">•</span>
                <span className="flex-1 text-slate-200">{trimmed.slice(1).trim()}</span>
              </div>
            );
          }

          return <p key={idx}>{trimmed}</p>;
        })}
      </div>
    );
  };

  return (
    <>
      {/* Floating Trigger Button (When chat is closed) */}
      {!isOpen && (
        <div className="hidden lg:block fixed bottom-6 right-6 z-50">
          <button
            onClick={() => {
              setIsOpen(true);
            }}
            className="w-14 h-14 rounded-full flex items-center justify-center text-white shadow-xl bg-gradient-to-tr from-[#ea580c] via-[#f97316] to-[#fb923c] ring-4 ring-orange-500/25 hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer"
            aria-label="Open AI Assistant"
            title="Open GrowthPilot AI Assistant"
          >
            <Bot className="w-6 h-6 text-white" />
          </button>
        </div>
      )}

      {/* Chat Window: Fullscreen (isMaximized) OR Floating Window */}
      {isOpen && (
        <div
          data-chat-window="true"
          className={`z-50 flex flex-col bg-[#0e1611] text-slate-100 transition-all duration-200 overflow-hidden no-scrollbar scrollbar-none ${
            isMaximized
              ? 'fixed inset-0 w-full h-[100dvh] rounded-none shadow-2xl'
              : 'fixed inset-x-0 bottom-0 top-12 sm:top-auto sm:inset-x-auto sm:bottom-24 sm:right-6 rounded-t-3xl sm:rounded-3xl border border-[#273d2f] shadow-2xl sm:w-[440px] sm:h-[620px] sm:max-h-[85vh]'
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#223529] bg-[#0c140f] shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-orange-500/20 border border-orange-500/30 flex items-center justify-center text-orange-400 shrink-0">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white tracking-tight">GrowthPilot AI</h3>
                <p className="text-xs text-emerald-400 font-medium flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span>Marketing Intelligence Assistant</span>
                </p>
              </div>
            </div>

            {/* Header Action Controls */}
            <div className="flex items-center gap-1 text-slate-400">
              <button
                onClick={handleClearChat}
                title="Restart Chat"
                className="p-1.5 hover:text-white hover:bg-white/10 rounded-lg transition cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>

              {/* Maximize / Fullscreen Toggle Button */}
              <button
                onClick={() => setIsMaximized(!isMaximized)}
                title={isMaximized ? 'Restore Normal Window' : 'Maximize to Full Page'}
                className="p-1.5 hover:text-white hover:bg-white/10 rounded-lg transition cursor-pointer text-orange-400 hover:text-orange-300"
              >
                {isMaximized ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>

              {/* Close Button */}
              <button
                onClick={() => {
                  setIsOpen(false);
                  setIsMaximized(false);
                }}
                title="Close Chat"
                className="p-1.5 hover:text-white hover:bg-white/10 rounded-lg transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
            {/* Message List (Scrollbar hidden) */}
            <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar scrollbar-none chatbot-messages p-4 sm:p-6 space-y-4">
                <div className={`space-y-4 ${isMaximized ? 'max-w-4xl mx-auto w-full' : ''}`}>
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`relative group rounded-2xl px-4 py-3 shadow-sm ${
                          isMaximized ? 'max-w-[75%]' : 'max-w-[88%]'
                        } ${
                          msg.role === 'user'
                            ? 'bg-orange-500 text-white rounded-tr-xs'
                            : 'bg-[#152219] border border-[#283e30] text-slate-100 rounded-tl-xs'
                        }`}
                      >
                        {/* Copy button */}
                        {msg.role === 'assistant' && (
                          <button
                            onClick={() => handleCopy(msg.content, msg.id)}
                            title="Copy response"
                            className="absolute top-2.5 right-2.5 opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-white transition bg-[#0d1610]/80 rounded border border-[#273d2f] cursor-pointer"
                          >
                            {copiedId === msg.id ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        )}

                        {/* Clean normal text content (no asterisks, no badges, no weird symbols) */}
                        {renderCleanContent(msg.content)}

                        {/* Timestamp */}
                        <div
                          className={`text-xs mt-1.5 text-right font-medium ${
                            msg.role === 'user' ? 'text-orange-200' : 'text-slate-400'
                          }`}
                        >
                          {msg.timestamp}
                        </div>
                      </div>

                      {/* Quick suggestion chips (clean normal text without symbols) */}
                      {msg.role === 'assistant' && msg.quickSuggestions && msg.quickSuggestions.length > 0 && (
                        <div className={`flex flex-wrap gap-1.5 mt-2.5 ${isMaximized ? 'max-w-[75%]' : 'max-w-[92%]'}`}>
                          {msg.quickSuggestions.map((suggestion, sIdx) => (
                            <button
                              key={sIdx}
                              onClick={() => handleSendMessage(suggestion)}
                              className="text-xs font-semibold px-3 py-1.5 rounded-full bg-[#15231a] hover:bg-orange-500/20 hover:text-orange-300 text-slate-300 border border-[#263c2e] hover:border-orange-500/40 transition flex items-center gap-1.5 active:scale-95 cursor-pointer shadow-xs"
                            >
                              <span>{suggestion}</span>
                              <ArrowUpRight className="w-3 h-3 text-orange-400" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Loading State */}
                  {loading && (
                    <div className="flex items-start gap-2">
                      <div className="bg-[#152219] border border-[#283e30] rounded-2xl rounded-tl-xs px-4 py-3 flex items-center gap-2.5 text-slate-300 text-xs">
                        <Loader2 className="w-4 h-4 text-orange-400 animate-spin" />
                        <span>GrowthPilot AI is thinking...</span>
                      </div>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>
              </div>

              {/* Input Bar */}
              <div className="p-3.5 sm:p-4 bg-[#0b130e] border-t border-[#223529] shrink-0">
                <div className={`${isMaximized ? 'max-w-4xl mx-auto w-full' : ''}`}>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSendMessage();
                    }}
                    className="flex items-center gap-2 bg-[#142018] rounded-2xl border border-[#283e30] p-1.5 focus-within:border-orange-500/60 focus-within:ring-2 focus-within:ring-orange-500/20 transition shadow-inner"
                  >
                    <input
                      ref={inputRef}
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder="Type your question or request..."
                      disabled={loading}
                      className="flex-1 bg-transparent text-white placeholder-slate-400 text-xs sm:text-sm px-3 py-1.5 focus:outline-none"
                    />

                    <button
                      type="submit"
                      disabled={!input.trim() || loading}
                      className="p-2.5 bg-orange-500 hover:bg-orange-600 disabled:opacity-30 text-white rounded-xl shadow-md shadow-orange-500/30 transition active:scale-95 shrink-0 cursor-pointer"
                      title="Send message"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </div>
              </div>
            </div>
        </div>
      )}
    </>
  );
};