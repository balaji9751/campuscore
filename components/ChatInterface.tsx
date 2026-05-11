
import React, { useState, useEffect, useRef } from 'react';
import { Send, Image as ImageIcon, Video, Mic, Paperclip, X, Loader2 } from 'lucide-react';
import { supabase, sendMessage, fetchMessages, subscribeToMessages, uploadChatMedia } from '../services/supabaseService';
import { User } from '../types';

interface Message {
    id: string;
    sender_id: string;
    receiver_id: string;
    content: string;
    media_url?: string;
    media_type: 'text' | 'image' | 'video' | 'audio' | 'file';
    created_at: string;
    is_read: boolean;
}

interface ChatInterfaceProps {
    currentUser: User;
    otherUser: User;
    height?: string;
    onBack?: () => void;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({ currentUser, otherUser, height = 'h-[600px]', onBack }) => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [mediaFile, setMediaFile] = useState<File | null>(null);
    const [mediaType, setMediaType] = useState<'image' | 'video' | 'audio' | 'file'>('image');
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        loadMessages();
        const subscription = subscribeToMessages(currentUser.id, (payload) => {
            if (payload.new.sender_id === otherUser.id || payload.new.receiver_id === otherUser.id) {
                setMessages((prev) => [...prev, payload.new]);
                scrollToBottom();
            }
        });

        return () => {
            subscription.unsubscribe();
        };
    }, [currentUser.id, otherUser.id]);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const loadMessages = async () => {
        try {
            setLoading(true);
            const data = await fetchMessages(currentUser.id, otherUser.id);
            setMessages(data || []);

            // Mark unread messages from other user as read
            const unreadFromOther = data?.filter(m => m.receiver_id === currentUser.id && !m.is_read) || [];
            if (unreadFromOther.length > 0) {
                await markMessagesAsRead(unreadFromOther.map(m => m.id));
            }
        } catch (error) {
            console.error('Error loading messages:', error);
        } finally {
            setLoading(false);
        }
    };

    const markMessagesAsRead = async (messageIds: string[]) => {
        try {
            const { error } = await supabase
                .from('messages')
                .update({ is_read: true })
                .in('id', messageIds);

            if (error) throw error;

            // Update local state
            setMessages(prev => prev.map(m =>
                messageIds.includes(m.id) ? { ...m, is_read: true } : m
            ));
        } catch (error) {
            console.error('Error marking messages as read:', error);
        }
    };

    const handleSend = async (e?: React.FormEvent) => {
        e?.preventDefault();
        if ((!newMessage.trim() && !mediaFile) || sending) return;

        try {
            setSending(true);
            let mediaUrl = undefined;
            let type: any = 'text';

            if (mediaFile) {
                mediaUrl = await uploadChatMedia(mediaFile);
                type = mediaType;
            }

            const message = await sendMessage(
                currentUser.id,
                otherUser.id,
                newMessage,
                mediaUrl,
                type
            );

            setMessages((prev) => [...prev, message]);
            setNewMessage('');
            setMediaFile(null);
            scrollToBottom();
        } catch (error) {
            console.error('Error sending message:', error);
            alert('Failed to send message');
        } finally {
            setSending(false);
        }
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'video' | 'audio' | 'file') => {
        if (e.target.files?.[0]) {
            setMediaFile(e.target.files[0]);
            setMediaType(type);
        }
    };

    const triggerFileSelect = (type: 'image' | 'video' | 'audio' | 'file') => {
        setMediaType(type);
        if (fileInputRef.current) {
            fileInputRef.current.accept = type === 'image' ? 'image/*' : type === 'video' ? 'video/*' : type === 'audio' ? 'audio/*' : '*/*';
            fileInputRef.current.click();
        }
    };

    return (
        <div className={`flex flex-col bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden ${height}`}>
            {/* Header */}
            <div className="p-4 border-b border-slate-100 flex items-center gap-3 bg-slate-50/50">
                {onBack && (
                    <button
                        onClick={onBack}
                        className="p-2 md:hidden hover:bg-slate-200 rounded-full transition-colors mr-1"
                    >
                        <X size={20} className="text-slate-600" />
                    </button>
                )}
                <div className="w-10 h-10 rounded-full bg-slate-200 overflow-hidden flex-shrink-0">
                    {otherUser.avatar ? (
                        <img src={otherUser.avatar} alt={otherUser.name} className="w-full h-full object-cover" />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-500 font-bold text-lg">
                            {otherUser.name.charAt(0)}
                        </div>
                    )}
                </div>
                <div>
                    <h3 className="font-bold text-slate-800">{otherUser.name}</h3>
                    <p className="text-xs text-slate-500 capitalize">{otherUser.role.toLowerCase()}</p>
                </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/30">
                {loading ? (
                    <div className="flex justify-center items-center h-full text-slate-400">
                        <Loader2 className="animate-spin mr-2" /> Loading chat...
                    </div>
                ) : messages.length === 0 ? (
                    <div className="flex justify-center items-center h-full text-slate-400 text-sm italic">
                        No messages yet. Start the conversation!
                    </div>
                ) : (
                    messages.map((msg) => {
                        const isMe = msg.sender_id === currentUser.id;
                        return (
                            <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[80%] rounded-2xl p-3 ${isMe ? 'bg-blue-600 text-white rounded-br-none' : 'bg-white border border-slate-200 text-slate-800 rounded-bl-none shadow-sm'
                                    }`}>
                                    {msg.media_url && (
                                        <div className="mb-2 rounded-lg overflow-hidden">
                                            {msg.media_type === 'image' && <img src={msg.media_url} alt="Shared image" className="max-w-full max-h-60 object-cover" />}
                                            {msg.media_type === 'video' && <video src={msg.media_url} controls className="max-w-full max-h-60" />}
                                            {msg.media_type === 'audio' && <audio src={msg.media_url} controls className="w-full min-w-[200px]" />}
                                            {msg.media_type === 'file' && (
                                                <a href={msg.media_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 underline text-sm">
                                                    <Paperclip size={14} /> Attachment
                                                </a>
                                            )}
                                        </div>
                                    )}
                                    <p className="whitespace-pre-wrap text-sm">{msg.content}</p>
                                    <div className={`text-[10px] mt-1 text-right flex items-center justify-end gap-1 ${isMe ? 'text-blue-200' : 'text-slate-400'}`}>
                                        {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })}
                                        {isMe && (
                                            <span className="flex items-center">
                                                {msg.is_read ? (
                                                    <span className="text-blue-300">✓✓</span>
                                                ) : (
                                                    <span className="text-blue-200">✓</span>
                                                )}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-4 bg-white border-t border-slate-100">
                {mediaFile && (
                    <div className="flex items-center gap-2 mb-2 p-2 bg-slate-50 rounded-lg text-xs text-slate-600 border border-slate-200">
                        <Paperclip size={14} />
                        <span className="truncate max-w-[200px]">{mediaFile.name}</span>
                        <button onClick={() => setMediaFile(null)} className="text-red-500 hover:text-red-700 ml-auto">
                            <X size={14} />
                        </button>
                    </div>
                )}
                <form onSubmit={handleSend} className="flex items-end gap-2">
                    <div className="flex gap-1 pb-2">
                        <input
                            type="file"
                            ref={fileInputRef}
                            className="hidden"
                            onChange={(e) => handleFileSelect(e, mediaType)}
                        />
                        <button type="button" onClick={() => triggerFileSelect('image')} className="p-2 text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded-full transition-colors" title="Send Image">
                            <ImageIcon size={20} />
                        </button>
                        <button type="button" onClick={() => triggerFileSelect('video')} className="p-2 text-slate-400 hover:text-purple-500 hover:bg-purple-50 rounded-full transition-colors" title="Send Video">
                            <Video size={20} />
                        </button>
                        <button type="button" onClick={() => triggerFileSelect('audio')} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors" title="Send Audio">
                            <Mic size={20} />
                        </button>
                    </div>
                    <div className="flex-1 bg-slate-50 border border-slate-200 rounded-xl p-2 focus-within:ring-2 focus-within:ring-blue-100 focus-within:border-blue-400 transition-all">
                        <textarea
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handleSend();
                                }
                            }}
                            placeholder="Type your message..."
                            className="w-full bg-transparent border-none outline-none text-sm resize-none max-h-24"
                            rows={1}
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={sending || (!newMessage.trim() && !mediaFile)}
                        className="p-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/20 transition-all flex-shrink-0"
                    >
                        {sending ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}
                    </button>
                </form>
            </div>
        </div>
    );
};
