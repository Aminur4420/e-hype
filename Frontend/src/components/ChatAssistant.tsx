import React, { useEffect, useRef, useState } from 'react';
import { MessageCircle, X, Send, Loader2, User, Minimize2, Maximize2, ShieldCheck, MessageSquare } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../services/api';
import { fetchGeneralSettings, PublicSettings } from '../services/storefrontApi';
import { fetchMyChat, fetchMyChats, sendMyChatMessage, startSupportChat, SupportChatMessage } from '../services/chatApi';

const ChatAssistant: React.FC = () => {
  const { user, profile } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<SupportChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isAdminTyping, setIsAdminTyping] = useState(false);
  const [chatId, setChatId] = useState<string | null>(sessionStorage.getItem('activeChatId'));
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const buildSupportMessage = () => {
    const template = profile?.customAutoMessage
      || settings?.chatAutoMessage
      || 'Hello! How can we help you today? Our team will get back to you soon.';
    const firstName = profile?.displayName?.trim().split(/\s+/)[0] || 'there';

    return template.replace(/{name}/g, firstName);
  };

  const buildFallbackMessages = (): SupportChatMessage[] => ([
    {
      id: 'support-intro',
      chatId: chatId || '',
      userId: user?.uid || '',
      senderType: 'system',
      senderName: 'E-HYPE Support',
      role: 'model',
      text: buildSupportMessage(),
      timestamp: new Date().toISOString(),
      read: true,
      isRead: true,
      source: 'auto',
    },
  ]);

  const applyFallbackMessages = () => {
    setMessages(buildFallbackMessages());
    setIsAdminTyping(false);
  };

  useEffect(() => {
    let isActive = true;

    const loadSettings = async () => {
      try {
        const nextSettings = await fetchGeneralSettings();
        if (isActive) {
          setSettings(nextSettings);
        }
      } catch (error) {
        console.error('Error fetching chat settings:', error);
      }
    };

    void loadSettings();

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (!user) {
      sessionStorage.removeItem('activeChatId');
      setChatId(null);
      applyFallbackMessages();
      return;
    }

    let isActive = true;

    const loadExistingChat = async () => {
      try {
        const chats = await fetchMyChats();
        const storedChatId = sessionStorage.getItem('activeChatId');
        const nextChatId = storedChatId && chats.some((chat) => chat.id === storedChatId)
          ? storedChatId
          : chats[0]?.id || null;

        if (!nextChatId) {
          if (isActive) {
            sessionStorage.removeItem('activeChatId');
            setChatId(null);
            applyFallbackMessages();
          }
          return;
        }

        const thread = await fetchMyChat(nextChatId);
        if (!isActive) {
          return;
        }

        setChatId(thread.id);
        sessionStorage.setItem('activeChatId', thread.id);
        setMessages(thread.messages.length ? thread.messages : buildFallbackMessages());
        setIsAdminTyping(Boolean(thread.adminTyping));
      } catch (error) {
        if (!isActive) {
          return;
        }

        if (error instanceof ApiError && [401, 403, 404].includes(error.status)) {
          sessionStorage.removeItem('activeChatId');
          setChatId(null);
          applyFallbackMessages();
          return;
        }

        console.error('Error loading support chat:', error);
        applyFallbackMessages();
      }
    };

    void loadExistingChat();

    return () => {
      isActive = false;
    };
  }, [user?.uid, profile?.customAutoMessage, profile?.displayName, settings?.chatAutoMessage]);

  useEffect(() => {
    if (!user || !chatId || !isOpen || isMinimized) {
      return undefined;
    }

    let isActive = true;

    const refreshChat = async () => {
      try {
        const thread = await fetchMyChat(chatId);
        if (!isActive) {
          return;
        }

        setMessages(thread.messages.length ? thread.messages : buildFallbackMessages());
        setIsAdminTyping(Boolean(thread.adminTyping));
      } catch (error) {
        if (!isActive) {
          return;
        }

        if (error instanceof ApiError && error.status === 404) {
          sessionStorage.removeItem('activeChatId');
          setChatId(null);
          applyFallbackMessages();
          return;
        }

        console.error('Error refreshing support chat:', error);
      }
    };

    void refreshChat();
    const intervalId = window.setInterval(() => {
      void refreshChat();
    }, 4000);

    return () => {
      isActive = false;
      window.clearInterval(intervalId);
    };
  }, [user?.uid, chatId, isOpen, isMinimized, profile?.customAutoMessage, profile?.displayName, settings?.chatAutoMessage]);

  const handleTyping = (value: string) => {
    setInput(value);
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) {
      return;
    }

    if (!user) {
      toast.error('Please sign in to contact support');
      return;
    }

    const messageText = input.trim();
    const previousMessages = messages;
    const optimisticMessage: SupportChatMessage = {
      id: `temp-${Date.now()}`,
      chatId: chatId || '',
      userId: user.uid,
      senderType: 'user',
      senderName: profile?.displayName || user.displayName || 'You',
      role: 'user',
      text: messageText,
      timestamp: new Date().toISOString(),
      read: false,
      isRead: false,
      source: 'manual',
    };

    setInput('');
    setMessages((currentMessages) => [...currentMessages, optimisticMessage]);
    setIsLoading(true);

    let activeChatId = chatId;

    try {
      if (!activeChatId) {
        const startedChat = await startSupportChat();
        activeChatId = startedChat.id;
        setChatId(startedChat.id);
        sessionStorage.setItem('activeChatId', startedChat.id);
        setMessages(startedChat.messages.length ? startedChat.messages : previousMessages);
      }

      const updatedChat = await sendMyChatMessage(activeChatId, messageText);
      setMessages(updatedChat.messages.length ? updatedChat.messages : buildFallbackMessages());
      setIsAdminTyping(Boolean(updatedChat.adminTyping));
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        sessionStorage.removeItem('activeChatId');
        setChatId(null);
        applyFallbackMessages();
      } else if (activeChatId) {
        try {
          const restoredChat = await fetchMyChat(activeChatId);
          setMessages(restoredChat.messages.length ? restoredChat.messages : buildFallbackMessages());
          setIsAdminTyping(Boolean(restoredChat.adminTyping));
        } catch (refreshError) {
          console.error('Error restoring support chat after send failure:', refreshError);
          setMessages(previousMessages);
        }
      } else {
        setMessages(previousMessages);
      }

      if (error instanceof ApiError && [401, 403].includes(error.status)) {
        toast.error('Please sign in to contact support');
      } else {
        toast.error(error instanceof Error ? error.message : 'Failed to send message');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const openWhatsApp = () => {
    const number = settings?.whatsappNumber || settings?.phoneNumber || '';
    if (number) {
      const cleanNumber = number.replace(/\D/g, '');
      window.open(`https://wa.me/${cleanNumber}`, '_blank');
    }
  };

  return (
    <div className="fixed bottom-4 right-4 md:bottom-8 md:right-8 z-[100]">
      <AnimatePresence>
        {!isOpen && (
          <div className="flex flex-col items-center space-y-4">
            <motion.button
              initial={{ scale: 0, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0, opacity: 0, y: 20 }}
              onClick={openWhatsApp}
              title="Chat on WhatsApp"
              className="w-12 h-12 md:w-14 md:h-14 bg-emerald-600 text-white rounded-full flex items-center justify-center shadow-2xl hover:scale-110 transition-transform"
            >
              <svg className="w-6 h-6 md:w-7 md:h-7 fill-current" viewBox="0 0 24 24">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.067 2.877 1.215 3.076.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
              </svg>
            </motion.button>
            <motion.button
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              onClick={() => setIsOpen(true)}
              className="w-14 h-14 md:w-16 md:h-16 bg-black text-white rounded-full flex items-center justify-center shadow-2xl hover:scale-110 transition-transform"
            >
              <MessageCircle size={24} className="md:w-7 md:h-7" />
            </motion.button>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ y: 100, opacity: 0, scale: 0.9 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 100, opacity: 0, scale: 0.9 }}
            className={`bg-white rounded-3xl shadow-2xl border border-zinc-100 overflow-hidden flex flex-col transition-all duration-300 ${
              isMinimized
                ? 'h-16 w-64 md:h-20 md:w-80'
                : 'h-[500px] md:h-[600px] w-[calc(100vw-2rem)] md:w-[400px]'
            }`}
          >
            <div className="bg-black p-4 md:p-6 flex justify-between items-center text-white">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 md:w-10 md:h-10 bg-zinc-800 rounded-full flex items-center justify-center">
                  <MessageSquare size={16} className="md:w-5 md:h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-xs md:text-sm tracking-tight">Customer Support</h3>
                  <p className="text-[8px] md:text-[10px] text-zinc-400 font-bold uppercase tracking-widest">We're here to help</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setIsMinimized(!isMinimized)}
                  className="p-2 hover:bg-zinc-800 rounded-lg transition-colors"
                >
                  {isMinimized ? <Maximize2 size={16} /> : <Minimize2 size={16} />}
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-2 hover:bg-zinc-800 rounded-lg transition-colors"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {!isMinimized && (
              <>
                <div
                  ref={scrollRef}
                  className="flex-grow overflow-y-auto p-4 md:p-6 space-y-4 md:space-y-6 custom-scrollbar bg-zinc-50"
                >
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} max-w-[85%]`}>
                        <div className={`flex items-start space-x-3 ${msg.role === 'user' ? 'flex-row-reverse space-x-reverse' : ''}`}>
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                            msg.role === 'user' ? 'bg-zinc-200 text-zinc-600'
                              : msg.role === 'admin' ? 'bg-zinc-800 text-white' : 'bg-black text-white'
                          }`}>
                            {msg.role === 'user' ? <User size={14} />
                              : msg.role === 'admin' ? <ShieldCheck size={14} /> : <MessageSquare size={14} />}
                          </div>
                          <div className={`p-3 md:p-4 rounded-2xl text-[13px] md:text-sm leading-relaxed ${
                            msg.role === 'user'
                              ? 'bg-black text-white rounded-tr-none shadow-lg'
                              : msg.role === 'admin'
                                ? 'bg-zinc-800 text-white rounded-tl-none border border-zinc-700 shadow-sm'
                                : 'bg-white text-zinc-800 rounded-tl-none border border-zinc-100 shadow-sm'
                          }`}>
                            {msg.role === 'admin' && (
                              <p className="text-[9px] font-bold uppercase tracking-widest text-zinc-400 mb-1">Admin Reply</p>
                            )}
                            <div className="markdown-body">
                              <Markdown>{msg.text}</Markdown>
                            </div>
                          </div>
                        </div>
                        {msg.role === 'user' && (
                          <div className="flex items-center space-x-1 mt-1 px-2">
                            <span className="text-[8px] font-bold uppercase tracking-widest text-zinc-400">
                              {msg.read ? 'Read' : 'Sent'}
                            </span>
                            {msg.read && <ShieldCheck size={8} className="text-emerald-500" />}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  {isAdminTyping && (
                    <div className="flex justify-start">
                      <div className="flex items-start space-x-3">
                        <div className="w-8 h-8 bg-zinc-800 text-white rounded-full flex items-center justify-center">
                          <ShieldCheck size={14} />
                        </div>
                        <div className="bg-zinc-800 p-4 rounded-2xl rounded-tl-none border border-zinc-700 shadow-sm">
                          <div className="flex space-x-1">
                            <div className="w-1.5 h-1.5 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                            <div className="w-1.5 h-1.5 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                            <div className="w-1.5 h-1.5 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  {isLoading && (
                    <div className="flex justify-start">
                      <div className="flex items-start space-x-3">
                        <div className="w-8 h-8 bg-black text-white rounded-full flex items-center justify-center">
                          <MessageSquare size={14} />
                        </div>
                        <div className="bg-white p-4 rounded-2xl rounded-tl-none border border-zinc-100 shadow-sm">
                          <Loader2 size={16} className="animate-spin text-zinc-400" />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-4 md:p-6 bg-white border-t border-zinc-100">
                  <div className="relative">
                    <input
                      type="text"
                      value={input}
                      onChange={(e) => handleTyping(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                      placeholder="Ask me anything..."
                      className="w-full bg-zinc-50 border-none rounded-2xl py-3 md:py-4 pl-5 md:pl-6 pr-12 md:pr-14 text-sm focus:ring-2 focus:ring-black transition-all"
                    />
                    <button
                      onClick={handleSend}
                      disabled={!input.trim() || isLoading}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 md:w-10 md:h-10 bg-black text-white rounded-xl flex items-center justify-center hover:scale-105 transition-transform disabled:opacity-50 disabled:scale-100"
                    >
                      <Send size={16} className="md:w-4.5 md:h-4.5" />
                    </button>
                  </div>
                  <p className="mt-2 md:mt-3 text-[8px] md:text-[10px] text-zinc-400 font-bold uppercase tracking-widest text-center">
                    Powered by E-HYPE AI
                  </p>
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ChatAssistant;
