import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  Loader2,
  Send,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { isFirebaseConfigured } from '../lib/firebase';
import { askProjectMentor } from '../services/geminiClient';
import {
  deleteChatHistory,
  loadChatHistory,
  saveChatHistory,
} from '../services/firestoreService';
import type { ChatMessage, ProjectIdea } from '../types/project';
import { MarkdownRenderer } from './MarkdownRenderer';

interface MentorChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: ProjectIdea;
}

const SUGGESTED_PROMPTS = [
  'How should I start?',
  'What database should I use?',
  'How can I train the model?',
  'What dataset should I use?',
  'How do I deploy this?',
  'What should I demonstrate in my final presentation?',
  'How can I improve the accuracy?',
  'What if I have only 2 months?',
];

function readGuestHistory(storageKey: string): ChatMessage[] {
  try {
    const saved = window.localStorage.getItem(storageKey);
    if (saved) {
      const parsed = JSON.parse(saved) as ChatMessage[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore malformed localStorage
  }
  return [];
}

function createChatMessage(role: 'user' | 'assistant', content: string): ChatMessage {
  const uid =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${role}-${Math.random().toString(36).slice(2, 10)}`;
  return {
    id: `msg-${uid}`,
    role,
    content,
    timestamp: new Date().toISOString(),
  };
}

export function MentorChatModal({ isOpen, onClose, project }: MentorChatModalProps) {
  const { user, studentProfile } = useAuth();
  const userId = user?.uid ?? null;
  // Signed-in users persist to Firestore; guests keep a local draft so the demo works without keys.
  const syncToFirestore = Boolean(userId && isFirebaseConfigured);
  const conversationKey = `${userId ?? 'guest'}_${project.id}`;
  const localKey = `mentor_chat_${userId ?? 'guest'}_${project.id}`;

  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    !syncToFirestore || !userId ? readGuestHistory(localKey) : []
  );
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(Boolean(syncToFirestore && userId));
  const [error, setError] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const loadedKeyRef = useRef<string | null>(
    !syncToFirestore || !userId ? conversationKey : null
  );

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  // Load saved Firestore conversation when signed in
  useEffect(() => {
    if (!isOpen || !syncToFirestore || !userId) return;
    let cancelled = false;
    loadedKeyRef.current = null;

    queueMicrotask(() => {
      if (cancelled) return;
      setError(null);
      setConfirmClear(false);
      setHistoryLoading(true);
    });

    loadChatHistory(userId, project.id, project.title)
      .then((history) => {
        if (cancelled) return;
        setMessages(history);
        // Only enable saving once the stored conversation is known, so a failed
        // read can never overwrite history with an empty array.
        loadedKeyRef.current = conversationKey;
      })
      .catch((err) => {
        if (cancelled) return;
        const msg =
          err instanceof Error ? err.message : 'Could not load your saved mentor conversation.';
        setError(`${msg} New messages in this session will not be saved.`);
      })
      .finally(() => {
        if (!cancelled) setHistoryLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, syncToFirestore, userId, conversationKey, project.id, project.title]);

  // Persist every change once the conversation is loaded.
  useEffect(() => {
    if (!isOpen) return;
    if (loadedKeyRef.current !== conversationKey) return;

    if (syncToFirestore && userId) {
      void saveChatHistory(userId, project.id, project.title, messages).catch((err) => {
        const msg = err instanceof Error ? err.message : 'Could not save this conversation.';
        setError(`Conversation not saved to Firestore. ${msg}`);
      });
    } else {
      try {
        window.localStorage.setItem(localKey, JSON.stringify(messages));
      } catch {
        // Ignore storage quota issues
      }
    }
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen, conversationKey, localKey, project.id, project.title, syncToFirestore, userId]);

  if (!isOpen) return null;

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    setError(null);
    const userMsg = createChatMessage('user', trimmed);

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      const reply = await askProjectMentor({
        project,
        studentProfile,
        message: trimmed,
        history: messages,
      });

      const assistantMsg = createChatMessage('assistant', reply);
      setMessages([...nextMessages, assistantMsg]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach AI Mentor.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleClearHistory = () => {
    setMessages([]);
    setConfirmClear(false);
    setError(null);
    if (syncToFirestore && userId) {
      void deleteChatHistory(userId, project.id).catch((err) => {
        const msg = err instanceof Error ? err.message : 'Could not clear the saved conversation.';
        setError(msg);
      });
    }
    try {
      window.localStorage.removeItem(localKey);
    } catch {
      // Ignore
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#1B1E4A]/60 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mentor-modal-title"
    >
      <div className="flex h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#E5E3DA] bg-[#F7F6F1] shadow-sm">
        {/* Navy Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#14173B] bg-[#1B1E4A] px-5 py-4 text-white">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#AFAEA2]/35 bg-[#14173B]">
              <Bot className="h-4 w-4 text-[#D21319]" />
            </div>
            <div className="min-w-0">
              <h2 id="mentor-modal-title" className="font-display text-base font-bold text-white">
                Contextual AI Capstone Mentor
              </h2>
              <p className="truncate font-mono text-[11px] text-[#AFAEA2]">
                Grounded in: {project.title}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {messages.length > 0 && !confirmClear && (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#AFAEA2]/30 bg-[#14173B] px-3 py-1.5 text-xs font-medium text-[#EFEEE8] hover:border-[#D21319] hover:text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear History
              </button>
            )}

            {confirmClear && (
              <div className="flex items-center gap-1.5 rounded-md border border-[#D21319] bg-[#14173B] px-2.5 py-1">
                <span className="text-[11px] text-[#EFEEE8]">Clear chat?</span>
                <button
                  type="button"
                  onClick={handleClearHistory}
                  className="rounded bg-[#D21319] px-2 py-0.5 text-[11px] font-semibold text-white"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded border border-[#AFAEA2]/30 px-2 py-0.5 text-[11px] text-[#EFEEE8]"
                >
                  Cancel
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close AI Mentor"
              className="rounded-md border border-[#AFAEA2]/30 p-2 text-[#EFEEE8] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Message List */}
        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
          {historyLoading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-xs text-[#686979]">
              <Loader2 className="h-4 w-4 animate-spin text-[#D21319]" />
              Loading your saved mentor conversation from Firestore...
            </div>
          ) : messages.length === 0 ? (
            <div className="mx-auto max-w-2xl py-6">
              <div className="border-b border-[#E5E3DA] pb-4 text-center">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#D21319]">
                  Project-Aware Advisory
                </span>
                <h3 className="font-display mt-1 text-lg font-bold text-[#1B1E4A]">
                  Ask anything about {project.title}
                </h3>
                <p className="mt-1 text-xs text-[#686979]">
                  Context loaded: {project.technologyStack.slice(0, 4).join(', ')} ·{' '}
                  {project.progressPercent}% roadmap complete.
                </p>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="rounded-lg border border-[#E5E3DA] bg-[#FFFFFF] px-3.5 py-2.5 text-left text-xs font-medium text-[#1B1E4A] transition-colors hover:border-[#1B1E4A]"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex items-start gap-3 ${
                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {msg.role === 'assistant' && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E5E3DA] bg-[#FFFFFF] text-[#1B1E4A]">
                      <Bot className="h-4 w-4 text-[#D21319]" />
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] rounded-lg px-4 py-3 ${
                      msg.role === 'user'
                        ? 'bg-[#1B1E4A] text-sm text-white'
                        : 'border border-[#E5E3DA] bg-[#FFFFFF] text-[#1B1E4A]'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                    ) : (
                      <MarkdownRenderer content={msg.content} />
                    )}
                  </div>

                  {msg.role === 'user' && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E5E3DA] bg-[#EFEEE8] text-[#1B1E4A]">
                      <UserIcon className="h-4 w-4" />
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E5E3DA] bg-[#FFFFFF]">
                    <Bot className="h-4 w-4 text-[#D21319]" />
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-lg border border-[#E5E3DA] bg-[#FFFFFF] px-4 py-3 text-xs text-[#686979]">
                    <Loader2 className="h-4 w-4 animate-spin text-[#D21319]" />
                    Reviewing blueprint &amp; crafting technical guidance...
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {/* Inline Error Banner */}
        {error && (
          <div
            role="alert"
            className="mx-5 mb-2 flex items-center gap-2 rounded-lg border border-[#D21319]/40 bg-[#D21319]/5 px-3.5 py-2 text-xs text-[#D21319]"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="flex-1">{error}</span>
          </div>
        )}

        {/* Quick Chips when conversation active */}
        {messages.length > 0 && (
          <div className="flex gap-2 overflow-x-auto border-t border-[#E5E3DA] bg-[#EFEEE8] px-5 py-2">
            {SUGGESTED_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={loading}
                onClick={() => void sendMessage(prompt)}
                className="shrink-0 rounded-md border border-[#E5E3DA] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-medium text-[#1B1E4A] hover:border-[#1B1E4A] disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}

        {/* Input Form */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2.5 border-t border-[#E5E3DA] bg-[#FFFFFF] px-4 py-3 sm:px-5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            aria-label="Message for AI Mentor"
            placeholder="Ask about database schema, model training, deployment, or viva defense..."
            className="flex-1 rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] px-4 py-2.5 text-sm text-[#1B1E4A] placeholder-[#686979] focus:border-[#1B1E4A] focus:bg-white"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Send message to AI Mentor"
            className="pm-btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
