import React, { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { MessageSquare, Trash2, User, Clock, ChevronRight, Search, Send, ShieldCheck, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import AdminSidebar from '../components/AdminSidebar';
import { ApiError } from '../services/api';
import { deleteAdminChat, fetchAdminChat, fetchAdminChats, sendAdminChatMessage, SupportChatSummary, SupportChatThread } from '../services/chatApi';

const AdminChats: React.FC = () => {
  const [sessions, setSessions] = useState<SupportChatSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [selectedSession, setSelectedSession] = useState<SupportChatThread | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [selectedSession?.messages.length]);

  useEffect(() => {
    let isActive = true;

    const loadSessions = async (silent: boolean = false) => {
      if (!silent && isActive) {
        setLoading(true);
      }

      try {
        const chats = await fetchAdminChats();
        if (!isActive) {
          return;
        }

        setSessions(chats);
        if (selectedChatId && !chats.some((chat) => chat.id === selectedChatId)) {
          setSelectedChatId(null);
          setSelectedSession(null);
        }
      } catch (error) {
        if (!silent && isActive) {
          toast.error(error instanceof Error ? error.message : 'Failed to load chats');
        } else {
          console.error('Error polling admin chats:', error);
        }
      } finally {
        if (!silent && isActive) {
          setLoading(false);
        }
      }
    };

    void loadSessions();
    const intervalId = window.setInterval(() => {
      void loadSessions(true);
    }, 5000);

    return () => {
      isActive = false;
      window.clearInterval(intervalId);
    };
  }, [selectedChatId]);

  useEffect(() => {
    if (!selectedChatId) {
      return;
    }

    const sessionSummary = sessions.find((session) => session.id === selectedChatId);
    if (sessionSummary && (!selectedSession || selectedSession.id !== selectedChatId)) {
      setSelectedSession({
        ...sessionSummary,
        messages: [],
      });
    }
  }, [selectedChatId, sessions]);

  useEffect(() => {
    if (!selectedChatId) {
      return undefined;
    }

    let isActive = true;

    const loadThread = async (silent: boolean = false) => {
      try {
        const thread = await fetchAdminChat(selectedChatId);
        if (isActive) {
          setSelectedSession(thread);
        }
      } catch (error) {
        if (!isActive) {
          return;
        }

        if (error instanceof ApiError && error.status === 404) {
          setSelectedChatId(null);
          setSelectedSession(null);
          return;
        }

        if (!silent) {
          toast.error(error instanceof Error ? error.message : 'Failed to load chat thread');
        } else {
          console.error('Error polling admin chat thread:', error);
        }
      }
    };

    void loadThread();
    const intervalId = window.setInterval(() => {
      void loadThread(true);
    }, 4000);

    return () => {
      isActive = false;
      window.clearInterval(intervalId);
    };
  }, [selectedChatId]);

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChatId || !reply.trim() || sending) {
      return;
    }

    setSending(true);
    try {
      const updatedChat = await sendAdminChatMessage(selectedChatId, reply.trim());
      setSelectedSession(updatedChat);
      setReply('');
      setSessions(await fetchAdminChats());
      toast.success('Reply sent');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to send reply');
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this chat history?')) {
      return;
    }

    try {
      await deleteAdminChat(id);
      setSessions((currentSessions) => currentSessions.filter((session) => session.id !== id));
      if (selectedChatId === id) {
        setSelectedChatId(null);
        setSelectedSession(null);
      }
      toast.success('Chat deleted');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete chat');
    }
  };

  const filteredSessions = sessions.filter((session) => (
    session.userEmail.toLowerCase().includes(searchTerm.toLowerCase())
    || session.userName.toLowerCase().includes(searchTerm.toLowerCase())
  ));

  const currentSession = selectedSession;

  if (loading) {
    return <div className="h-screen flex items-center justify-center bg-zinc-50"><div className="w-12 h-12 border-4 border-black border-t-transparent rounded-full animate-spin"></div></div>;
  }

  return (
    <div className="flex bg-zinc-50">
      <AdminSidebar />

      <main className="flex-1 p-8 md:p-12 min-w-0">
        <div className="max-w-7xl mx-auto space-y-12">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div>
              <h1 className="text-4xl font-bold tracking-tight">AI Chat Logs</h1>
              <p className="text-zinc-400 font-bold uppercase tracking-widest text-xs mt-2">Monitor AI interactions and customer inquiries</p>
            </div>
            <div className="relative w-full md:w-80">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-zinc-400" size={20} />
              <input
                type="text"
                placeholder="Search by user or email..."
                className="minimal-input w-full !pl-16 py-4"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
            <div className="lg:col-span-1 space-y-4 max-h-[700px] overflow-y-auto pr-2 custom-scrollbar">
              {filteredSessions.length === 0 ? (
                <div className="text-center py-20 bg-white rounded-3xl border border-zinc-100">
                  <MessageSquare size={48} className="mx-auto text-zinc-200 mb-4" />
                  <p className="text-zinc-400 font-bold uppercase tracking-widest text-xs">No chats found</p>
                </div>
              ) : (
                filteredSessions.map((session) => (
                  <motion.div
                    key={session.id}
                    layoutId={session.id}
                    onClick={() => setSelectedChatId(session.id)}
                    className={`p-6 rounded-3xl border cursor-pointer transition-all ${
                      selectedChatId === session.id
                        ? 'border-black bg-zinc-50 shadow-lg'
                        : 'border-zinc-100 bg-white hover:border-zinc-300'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-zinc-100 rounded-full flex items-center justify-center">
                          <User size={20} />
                        </div>
                        <div>
                          <h4 className="font-bold text-sm">{session.userName}</h4>
                          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">{session.userEmail}</p>
                          {session.userTyping && (
                            <p className="text-[10px] text-emerald-500 font-bold animate-pulse mt-1">Typing...</p>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={(e) => handleDelete(session.id, e)}
                        className="p-2 text-zinc-300 hover:text-red-500 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2 text-zinc-400">
                        <Clock size={12} />
                        <span className="text-[10px] font-bold uppercase tracking-widest">
                          {session.lastMessageAt ? new Date(session.lastMessageAt).toLocaleString() : 'Recent'}
                        </span>
                      </div>
                      <div className="flex items-center space-x-1 text-black font-bold text-[10px] uppercase tracking-widest">
                        <span>{session.messagesCount} msgs</span>
                        <ChevronRight size={12} />
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </div>

            <div className="lg:col-span-2">
              <AnimatePresence mode="wait">
                {currentSession ? (
                  <motion.div
                    key={currentSession.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="minimal-card bg-white h-[700px] flex flex-col"
                  >
                    <div className="p-8 border-b border-zinc-50 flex justify-between items-center">
                      <div>
                        <h3 className="text-xl font-bold tracking-tight">{currentSession.userName}</h3>
                        <p className="text-xs text-zinc-400 font-bold uppercase tracking-widest">{currentSession.userEmail}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">Session ID</p>
                        <p className="text-xs font-mono text-zinc-300">#{currentSession.id.substring(0, 12)}</p>
                      </div>
                    </div>

                    <div className="flex-grow overflow-y-auto p-8 space-y-8 bg-zinc-50/50 custom-scrollbar" ref={scrollRef}>
                      {currentSession.messages.map((msg) => (
                        <div
                          key={msg.id}
                          className={`flex ${msg.role === 'user' ? 'justify-start' : 'justify-end'}`}
                        >
                          <div className={`flex flex-col ${msg.role === 'user' ? 'items-start' : 'items-end'} max-w-[80%]`}>
                            <div className={`flex items-start space-x-4 ${msg.role === 'user' ? '' : 'flex-row-reverse space-x-reverse'}`}>
                              <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm ${
                                msg.role === 'user' ? 'bg-zinc-200 text-zinc-600'
                                  : msg.role === 'admin' ? 'bg-zinc-800 text-white' : 'bg-black text-white'
                              }`}>
                                {msg.role === 'user' ? <User size={18} />
                                  : msg.role === 'admin' ? <ShieldCheck size={18} /> : <MessageSquare size={18} />}
                              </div>
                              <div className="space-y-2">
                                <div className={`p-6 rounded-3xl text-sm leading-relaxed shadow-sm ${
                                  msg.role === 'user'
                                    ? 'bg-white text-zinc-800 rounded-tl-none border border-zinc-100'
                                    : msg.role === 'admin'
                                      ? 'bg-zinc-800 text-white rounded-tr-none border border-zinc-700'
                                      : 'bg-black text-white rounded-tr-none'
                                }`}>
                                  {msg.role === 'admin' && (
                                    <p className="text-[9px] font-bold uppercase tracking-widest text-zinc-400 mb-2">Admin Reply</p>
                                  )}
                                  <div className="markdown-body">
                                    <Markdown>{msg.text}</Markdown>
                                  </div>
                                </div>
                                <p className={`text-[9px] font-bold uppercase tracking-widest text-zinc-400 ${msg.role === 'user' ? 'text-left' : 'text-right'}`}>
                                  {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString() : 'Just now'}
                                </p>
                              </div>
                            </div>
                            {msg.role === 'admin' && (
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
                      {currentSession.userTyping && (
                        <div className="flex justify-start">
                          <div className="flex items-start space-x-4">
                            <div className="w-10 h-10 bg-zinc-200 text-zinc-600 rounded-full flex items-center justify-center shadow-sm">
                              <User size={18} />
                            </div>
                            <div className="bg-white p-6 rounded-3xl rounded-tl-none border border-zinc-100 shadow-sm">
                              <div className="flex space-x-1">
                                <div className="w-1.5 h-1.5 bg-zinc-300 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                <div className="w-1.5 h-1.5 bg-zinc-300 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                <div className="w-1.5 h-1.5 bg-zinc-300 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    <form onSubmit={handleReply} className="p-8 border-t border-zinc-50 bg-white">
                      <div className="relative">
                        <textarea
                          value={reply}
                          onChange={(e) => setReply(e.target.value)}
                          placeholder="Type your reply here..."
                          className="minimal-input w-full pr-14 py-4 h-20 resize-none"
                        />
                        <button
                          type="submit"
                          disabled={!reply.trim() || sending}
                          className="absolute right-4 bottom-4 w-10 h-10 bg-black text-white rounded-xl flex items-center justify-center hover:scale-105 transition-transform disabled:opacity-50"
                        >
                          {sending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                        </button>
                      </div>
                    </form>
                  </motion.div>
                ) : (
                  <div className="minimal-card bg-white h-[700px] flex flex-col items-center justify-center text-center space-y-6">
                    <div className="w-24 h-24 bg-zinc-50 rounded-full flex items-center justify-center">
                      <MessageSquare size={48} className="text-zinc-200" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold tracking-tight">Select a conversation</h3>
                      <p className="text-zinc-400 font-bold uppercase tracking-widest text-[10px] mt-2">Choose a chat from the list to view full history and reply</p>
                    </div>
                  </div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminChats;
