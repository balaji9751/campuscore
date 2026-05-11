import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, X, Send, Bot, User as UserIcon, Loader2, Sparkles, Minimize2, Maximize2, AlertCircle } from 'lucide-react';

interface ChatMessage {
    id: string;
    text: string;
    sender: 'user' | 'ai';
    timestamp: Date;
}

// Retrieve API key from environment variables
const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY || '';

export const AIChatWidget: React.FC<{ user?: any }> = ({ user }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [isMinimized, setIsMinimized] = useState(false);
    const [messages, setMessages] = useState<ChatMessage[]>([
        {
            id: '1',
            text: `Hello ${user?.name?.split(' ')[0] || 'there'}! I am your AI campus assistant powered by Gemini. How can I help you today?`,
            sender: 'ai',
            timestamp: new Date()
        }
    ]);
    const [inputValue, setInputValue] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isTyping]);

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!inputValue.trim() || isTyping) return;

        const inputText = inputValue.trim();
        const newUserMsg: ChatMessage = {
            id: Date.now().toString(),
            text: inputText,
            sender: 'user',
            timestamp: new Date()
        };

        setMessages(prev => [...prev, newUserMsg]);
        setInputValue('');
        setIsTyping(true);

        try {
            // Import dynamically to avoid top-level issues
            const { generateChatResponse } = await import('../services/geminiService');
            
            // Prepare history for API
            const history = messages.map(m => ({ 
                role: m.sender === 'user' ? 'user' as const : 'ai' as const, 
                text: m.text 
            }));

            const responseText = await generateChatResponse(inputText, history);

            const newAiMsg: ChatMessage = {
                id: (Date.now() + 1).toString(),
                text: responseText,
                sender: 'ai',
                timestamp: new Date()
            };

            setMessages(prev => [...prev, newAiMsg]);
        } catch (error: any) {
            console.error("Gemini AI error:", error);
            setMessages(prev => [...prev, {
                id: (Date.now() + 1).toString(),
                text: `Sorry, I had trouble reaching the AI brain. Please try again.`,
                sender: 'ai',
                timestamp: new Date()
            }]);
        } finally {
            setIsTyping(false);
        }
    };

    // If completely closed, just show the floating button
    if (!isOpen) {
        return (
            <button
                onClick={() => setIsOpen(true)}
                className="fixed bottom-6 right-6 bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-4 rounded-full shadow-2xl hover:scale-105 transition-transform z-50 flex items-center justify-center group"
            >
                <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-20 rounded-full transition-opacity"></div>
                <Bot size={28} />
                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-orange-500"></span>
                </span>
            </button>
        );
    }

    return (
        <div className={`fixed right-6 bottom-6 z-50 flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 transition-all duration-300 ease-in-out overflow-hidden ${isMinimized ? 'w-72 h-14' : 'w-80 sm:w-96 h-[500px]'}`}>
            {/* Header */}
            <div
                className="bg-gradient-to-r from-blue-600 to-indigo-600 p-4 text-white flex justify-between items-center cursor-pointer select-none"
                onClick={() => setIsMinimized(!isMinimized)}
            >
                <div className="flex items-center gap-2">
                    <div className="bg-white/20 p-1.5 rounded-lg">
                        <Sparkles size={18} className="text-blue-100" />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm leading-tight text-white flex items-center gap-2">
                            Gemini AI
                            <span className="bg-green-500 w-2 h-2 rounded-full inline-block"></span>
                        </h3>
                        {!isMinimized && <p className="text-[10px] text-blue-100">{!GEMINI_API_KEY ? 'Setup Required' : 'Online & Ready'}</p>}
                    </div>
                </div>
                <div className="flex items-center gap-1">
                    <button
                        onClick={(e) => { e.stopPropagation(); setIsMinimized(!isMinimized); }}
                        className="p-1.5 hover:bg-white/20 rounded-lg transition-colors text-white/80 hover:text-white"
                    >
                        {isMinimized ? <Maximize2 size={16} /> : <Minimize2 size={16} />}
                    </button>
                    <button
                        onClick={(e) => { e.stopPropagation(); setIsOpen(false); }}
                        className="p-1.5 hover:bg-white/20 hover:text-red-300 rounded-lg transition-colors text-white/80"
                    >
                        <X size={18} />
                    </button>
                </div>
            </div>

            {/* Chat Body - Hidden when minimized */}
            <div className={`flex flex-col flex-1 overflow-hidden transition-all duration-300 ${isMinimized ? 'opacity-0 scale-y-0 h-0' : 'opacity-100 scale-y-100 h-full'}`}>
                {/* Error Banner for Missing Key */}
                {!GEMINI_API_KEY && (
                    <div className="bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 p-2 text-xs flex items-center justify-center gap-1 font-bold">
                        <AlertCircle size={14} /> Missing API Key! Add VITE_GEMINI_API_KEY to .env.local
                    </div>
                )}

                {/* Messages List */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50 dark:bg-slate-900/50 relative">
                    {messages.map((msg) => (
                        <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`flex max-w-[85%] gap-2 ${msg.sender === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${msg.sender === 'user' ? 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300' : 'bg-gradient-to-br from-blue-100 to-indigo-100 dark:from-blue-900/40 dark:to-indigo-900/40 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800'}`}>
                                    {msg.sender === 'user' ? <UserIcon size={14} /> : <Bot size={16} />}
                                </div>
                                <div className={`p-3 rounded-2xl text-sm shadow-sm ${msg.sender === 'user'
                                    ? 'bg-blue-600 text-white rounded-tr-sm'
                                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-100 dark:border-slate-700 rounded-tl-sm'
                                    }`}>
                                    <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                                    <p className={`text-[9px] mt-1.5 ${msg.sender === 'user' ? 'text-blue-200 text-right' : 'text-slate-400 text-left'}`}>
                                        {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </p>
                                </div>
                            </div>
                        </div>
                    ))}
                    {isTyping && (
                        <div className="flex justify-start">
                            <div className="flex max-w-[85%] gap-2 flex-row">
                                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 dark:from-blue-900/40 dark:to-indigo-900/40 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800 flex items-center justify-center flex-shrink-0">
                                    <Bot size={16} />
                                </div>
                                <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-tl-sm shadow-sm flex items-center gap-1.5 h-10">
                                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                                </div>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800">
                    <form onSubmit={handleSend} className="flex items-end gap-2 relative">
                        <textarea
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handleSend(e);
                                }
                            }}
                            placeholder="Ask Gemini anything..."
                            className="flex-1 bg-slate-50 dark:bg-slate-800 border-none outline-none text-sm resize-none rounded-2xl pl-4 pr-12 py-3 max-h-32 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500/20 transition-shadow"
                            rows={1}
                        />
                        <button
                            type="submit"
                            disabled={!inputValue.trim() || isTyping || !GEMINI_API_KEY}
                            className={`absolute right-1 bottom-1 p-2 text-white rounded-xl transition-colors shadow-sm
                                ${!inputValue.trim() || isTyping || !GEMINI_API_KEY
                                    ? 'bg-slate-400 opacity-50 cursor-not-allowed'
                                    : 'bg-blue-600 hover:bg-blue-700'
                                }`}
                        >
                            <Send size={16} className={isTyping ? 'opacity-0 scale-50' : 'opacity-100 scale-100'} />
                            {isTyping && <Loader2 size={16} className="absolute inset-0 m-auto animate-spin" />}
                        </button>
                    </form>
                    <div className="text-center mt-2">
                        <span className="text-[9px] text-slate-400 flex items-center justify-center gap-1">
                            <Sparkles size={8} /> Gemini can make mistakes. Check important info.
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
};
