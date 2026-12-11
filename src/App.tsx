import { useEffect, useRef, useState } from 'react';
import { AccountModal } from './components/AccountModal';
import { ChatWorkspace } from './components/ChatWorkspace';
import { OfflineIndicator } from './components/OfflineIndicator';
import { Sidebar } from './components/Sidebar';
import { StandaloneAppModal } from './components/StandaloneAppModal';
import { VodafoneWalletPanel } from './components/VodafoneWalletPanel';
import type {
  ActiveView,
  ChatMessage,
  Conversation,
  GroundingSource,
  LocalProfile,
  StudioMode,
  ThinkingMode,
  UILanguageCode,
  UsageLedgerEntry,
  WalletSettings,
} from './types/chat';
import { getLanguageMeta, getUIStrings } from './utils/i18n';
import {
  calculateEstimatedCreditEgp,
  deriveConversationTitle,
  parseSseDataLine,
} from './utils/zikoLogic';

const STORAGE_KEYS = {
  conversations: 'ziko_conversations_v1',
  activeId: 'ziko_active_conv_v1',
  wallet: 'ziko_wallet_settings_v1',
  ledger: 'ziko_usage_ledger_v1',
  profile: 'ziko_profile_v1',
  theme: 'ziko_theme_v1',
  language: 'ziko_language_v1',
};

const DEFAULT_WALLET: WalletSettings = {
  vodafoneNumber: '',
  ownerName: 'زيكو',
  ratePerSessionEgp: 1.5,
  monetizationModel: 'subscription',
};

const DEFAULT_PROFILE: LocalProfile = {
  name: 'زيكو',
  email: '',
};

function createEmptyConversation(defaultTitle = 'محادثة جديدة'): Conversation {
  return {
    id: `conv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: defaultTitle,
    messages: [],
    updatedAt: new Date().toISOString(),
  };
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [uiLanguage, setUiLanguage] = useState<UILanguageCode>(() => {
    const saved = readStorage<UILanguageCode>(STORAGE_KEYS.language, 'ar');
    return saved || 'ar';
  });

  const strings = getUIStrings(uiLanguage);
  const langMeta = getLanguageMeta(uiLanguage);

  const [conversations, setConversations] = useState<Conversation[]>(() => {
    const saved = readStorage<Conversation[]>(STORAGE_KEYS.conversations, []);
    return saved.length > 0 ? saved : [createEmptyConversation()];
  });

  const [activeConversationId, setActiveConversationId] = useState<string>(() => {
    const savedId = readStorage<string>(STORAGE_KEYS.activeId, '');
    return savedId;
  });

  const [walletSettings, setWalletSettings] = useState<WalletSettings>(() =>
    readStorage<WalletSettings>(STORAGE_KEYS.wallet, DEFAULT_WALLET),
  );
  const [usageLedger, setUsageLedger] = useState<UsageLedgerEntry[]>(() =>
    readStorage<UsageLedgerEntry[]>(STORAGE_KEYS.ledger, []),
  );
  const [profile, setProfile] = useState<LocalProfile>(() =>
    readStorage<LocalProfile>(STORAGE_KEYS.profile, DEFAULT_PROFILE),
  );
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = readStorage<'light' | 'dark'>(STORAGE_KEYS.theme, 'light');
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [activeView, setActiveView] = useState<ActiveView>('chat');
  const [thinkingMode, setThinkingMode] = useState<ThinkingMode>('fast');
  const [studioMode, setStudioMode] = useState<StudioMode>('chat');
  const [useSearch, setUseSearch] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );
  const [isAccountOpen, setIsAccountOpen] = useState<boolean>(false);
  const [isStandaloneOpen, setIsStandaloneOpen] = useState<boolean>(false);

  const abortControllerRef = useRef<AbortController | null>(null);

  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) ?? conversations[0];

  useEffect(() => {
    if (activeConversation && activeConversation.id !== activeConversationId) {
      setActiveConversationId(activeConversation.id);
    }
  }, [activeConversation, activeConversationId]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) {
        setIsSidebarOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#131314' : '#ffffff');
    }
    window.localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(theme));
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = langMeta.code;
    root.dir = langMeta.dir;
    window.localStorage.setItem(STORAGE_KEYS.language, JSON.stringify(uiLanguage));
  }, [uiLanguage, langMeta.code, langMeta.dir]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.conversations, JSON.stringify(conversations));
  }, [conversations]);

  useEffect(() => {
    if (activeConversationId) {
      window.localStorage.setItem(STORAGE_KEYS.activeId, JSON.stringify(activeConversationId));
    }
  }, [activeConversationId]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.wallet, JSON.stringify(walletSettings));
  }, [walletSettings]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.ledger, JSON.stringify(usageLedger));
  }, [usageLedger]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
  }, [profile]);

  const handleNewChat = (nextStudioMode?: StudioMode) => {
    if (nextStudioMode) {
      setStudioMode(nextStudioMode);
    }
    const existingEmpty = conversations.find((c) => c.messages.length === 0);
    if (existingEmpty) {
      setActiveConversationId(existingEmpty.id);
      setActiveView('chat');
      setErrorMessage(null);
      return;
    }
    const fresh = createEmptyConversation(strings.newChat);
    setConversations((prev) => [fresh, ...prev]);
    setActiveConversationId(fresh.id);
    setActiveView('chat');
    setErrorMessage(null);
  };

  const handleDeleteConversation = (id: string) => {
    setConversations((prev) => {
      const filtered = prev.filter((c) => c.id !== id);
      if (filtered.length === 0) {
        const fresh = createEmptyConversation(strings.newChat);
        setActiveConversationId(fresh.id);
        return [fresh];
      }
      if (activeConversationId === id) {
        setActiveConversationId(filtered[0].id);
      }
      return filtered;
    });
  };

  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsLoading(false);
  };

  const requestAssistantReply = async (
    targetConvId: string,
    historyMessages: ChatMessage[],
    titleForLedger: string,
    modeOverride?: StudioMode,
  ) => {
    const effectiveStudioMode = modeOverride ?? studioMode;
    setIsLoading(true);
    setErrorMessage(null);
    const assistantMsgId = `msg-${Date.now()}-ai`;
    let hasInsertedAssistant = false;
    let streamedText = '';
    let finalSources: GroundingSource[] = [];
    let finalTokens = 250;

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await fetch('/api/chat-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: historyMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          useSearch,
          thinkingMode,
          studioMode: effectiveStudioMode,
          uiLanguage,
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      if (!response.ok || !response.body || !contentType.includes('text/event-stream')) {
        const errBody = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error || 'حدث خطأ أثناء الاتصال بالخدمة.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const event = parseSseDataLine(line);
          if (!event) continue;

          if (event.type === 'chunk' && event.text) {
            streamedText += event.text;
            if (!hasInsertedAssistant) {
              hasInsertedAssistant = true;
              const initialMsg: ChatMessage = {
                id: assistantMsgId,
                role: 'assistant',
                content: streamedText,
                createdAt: new Date().toISOString(),
                sources: [],
                usedSearch: useSearch && effectiveStudioMode === 'chat',
                thinkingMode,
                studioMode: effectiveStudioMode,
              };
              setConversations((prev) =>
                prev.map((conv) =>
                  conv.id === targetConvId
                    ? {
                        ...conv,
                        messages: [...conv.messages, initialMsg],
                        updatedAt: new Date().toISOString(),
                      }
                    : conv,
                ),
              );
            } else {
              const latestText = streamedText;
              setConversations((prev) =>
                prev.map((conv) =>
                  conv.id === targetConvId
                    ? {
                        ...conv,
                        messages: conv.messages.map((m) =>
                          m.id === assistantMsgId ? { ...m, content: latestText } : m,
                        ),
                        updatedAt: new Date().toISOString(),
                      }
                    : conv,
                ),
              );
            }
          } else if (event.type === 'done') {
            finalSources = event.sources ?? [];
            finalTokens =
              event.estimatedTokens ?? Math.max(100, Math.ceil(streamedText.length / 4));
            setConversations((prev) =>
              prev.map((conv) =>
                conv.id === targetConvId
                  ? {
                      ...conv,
                      messages: conv.messages.map((m) =>
                        m.id === assistantMsgId
                          ? { ...m, sources: finalSources, estimatedTokens: finalTokens }
                          : m,
                      ),
                    }
                  : conv,
              ),
            );
          } else if (event.type === 'error') {
            throw new Error(event.error || 'تعذر إتمام الرد.');
          }
        }
      }

      if (!streamedText.trim()) {
        throw new Error('لم يتمكن النموذج من توليد رد نصي لهذه الرسالة.');
      }

      const estimatedCreditEgp = calculateEstimatedCreditEgp(
        finalTokens,
        walletSettings.ratePerSessionEgp,
      );

      setUsageLedger((prev) => [
        {
          id: `led-${Date.now()}`,
          conversationTitle: titleForLedger,
          createdAt: new Date().toISOString(),
          usedSearch: useSearch && effectiveStudioMode === 'chat',
          estimatedTokens: finalTokens,
          estimatedCreditEgp,
        },
        ...prev.slice(0, 99),
      ]);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      if (hasInsertedAssistant && !streamedText.trim()) {
        setConversations((prev) =>
          prev.map((conv) =>
            conv.id === targetConvId
              ? { ...conv, messages: conv.messages.filter((m) => m.id !== assistantMsgId) }
              : conv,
          ),
        );
      }
      setErrorMessage(
        err instanceof Error ? err.message : 'تعذر الاتصال بخادم Gmini 2.',
      );
    } finally {
      abortControllerRef.current = null;
      setIsLoading(false);
    }
  };

  const handleSendMessage = async (prompt: string, modeOverride?: StudioMode) => {
    if (!activeConversation || isLoading) return;
    if (modeOverride) {
      setStudioMode(modeOverride);
    }

    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      content: prompt,
      createdAt: new Date().toISOString(),
    };

    const nextTitle =
      activeConversation.messages.length === 0
        ? deriveConversationTitle(prompt)
        : activeConversation.title;

    const nextMessages = [...activeConversation.messages, userMessage];

    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === activeConversation.id
          ? {
              ...conv,
              title: nextTitle,
              messages: nextMessages,
              updatedAt: new Date().toISOString(),
            }
          : conv,
      ),
    );

    await requestAssistantReply(activeConversation.id, nextMessages, nextTitle, modeOverride);
  };

  const handleRetryLast = async () => {
    if (!activeConversation || isLoading || activeConversation.messages.length === 0) {
      return;
    }
    const last = activeConversation.messages[activeConversation.messages.length - 1];
    if (last.role !== 'user') return;
    await requestAssistantReply(
      activeConversation.id,
      activeConversation.messages,
      activeConversation.title,
    );
  };

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-white text-[#1f1f1f] dark:bg-[#131314] dark:text-[#e3e3e3]">
      <Sidebar
        isOpen={isSidebarOpen}
        onCloseMobile={() => setIsSidebarOpen(false)}
        conversations={conversations}
        activeConversationId={activeConversation?.id ?? ''}
        activeView={activeView}
        studioMode={studioMode}
        onSelectView={setActiveView}
        onSelectStudioMode={(mode) => {
          setStudioMode(mode);
          setActiveView('chat');
        }}
        onSelectConversation={(id) => {
          setActiveConversationId(id);
          setErrorMessage(null);
        }}
        onNewChat={() => handleNewChat()}
        onDeleteConversation={handleDeleteConversation}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        uiLanguage={uiLanguage}
        onChangeLanguage={setUiLanguage}
        profile={profile}
        onOpenAccount={() => setIsAccountOpen(true)}
        onOpenStandaloneGuide={() => setIsStandaloneOpen(true)}
      />

      {activeView === 'chat' ? (
        <ChatWorkspace
          messages={activeConversation?.messages ?? []}
          isLoading={isLoading}
          errorMessage={errorMessage}
          thinkingMode={thinkingMode}
          onChangeThinkingMode={setThinkingMode}
          studioMode={studioMode}
          onChangeStudioMode={setStudioMode}
          useSearch={useSearch}
          onToggleSearch={() => setUseSearch((prev) => !prev)}
          onSendMessage={handleSendMessage}
          onStopGeneration={handleStopGeneration}
          onRetryLast={handleRetryLast}
          onOpenSidebar={() => setIsSidebarOpen((prev) => !prev)}
          profile={profile}
          onOpenAccount={() => setIsAccountOpen(true)}
          uiLanguage={uiLanguage}
          onChangeLanguage={setUiLanguage}
          onOpenStandaloneGuide={() => setIsStandaloneOpen(true)}
        />
      ) : (
        <VodafoneWalletPanel
          settings={walletSettings}
          onSaveSettings={setWalletSettings}
          ledger={usageLedger}
          onClearLedger={() => setUsageLedger([])}
          totalConversations={conversations.filter((c) => c.messages.length > 0).length}
          onOpenSidebar={() => setIsSidebarOpen((prev) => !prev)}
        />
      )}

      <AccountModal
        isOpen={isAccountOpen}
        onClose={() => setIsAccountOpen(false)}
        profile={profile}
        onSaveProfile={setProfile}
      />

      <StandaloneAppModal
        isOpen={isStandaloneOpen}
        onClose={() => setIsStandaloneOpen(false)}
        language={uiLanguage}
      />

      <OfflineIndicator label={strings.offlineBanner} />
    </div>
  );
}
