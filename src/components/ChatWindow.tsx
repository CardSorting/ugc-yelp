import { useState, useEffect, useRef } from 'react';
import { Send, User as UserIcon, MessageSquare, ShieldAlert, ShieldCheck } from 'lucide-react';
import { auth } from '../firebase';
import { subscribeToUser, sendMessage, getChatMessages, markMessageAsRead, blockUser, unblockUser, checkAmIBlocked } from '../firebaseService';
import { Chat, Message, User } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface ChatWindowProps {
  chat: Chat;
  currentUser: User;
}

export default function ChatWindow({ chat, currentUser }: ChatWindowProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [otherUser, setOtherUser] = useState<User | null>(null);
  const [iBlockedOther, setIBlockedOther] = useState(false);
  const [otherBlockedMe, setOtherBlockedMe] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const otherUserId = chat.participants.find(id => id !== currentUser.uid);

  useEffect(() => {
    if (otherUserId) {
      const unsubscribe = subscribeToUser(otherUserId, setOtherUser);
      return () => unsubscribe();
    }
  }, [otherUserId]);

  useEffect(() => {
    if (otherUserId && currentUser.uid) {
      const unsub1 = checkAmIBlocked(currentUser.uid, otherUserId, setIBlockedOther);
      const unsub2 = checkAmIBlocked(otherUserId, currentUser.uid, setOtherBlockedMe);
      return () => {
        unsub1();
        unsub2();
      };
    }
  }, [otherUserId, currentUser.uid]);

  useEffect(() => {
    if (chat.id) {
      const unsubscribe = getChatMessages(chat.id, (msgs) => {
        setMessages(msgs);
        // Mark unread messages as read
        msgs.forEach(m => {
          if (m.senderId !== currentUser.uid && !m.read) {
            markMessageAsRead(chat.id!, m.id!);
          }
        });
      });
      return () => unsubscribe();
    }
  }, [chat.id, currentUser.uid]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !chat.id || iBlockedOther || otherBlockedMe) return;

    const text = newMessage.trim();
    setNewMessage('');
    await sendMessage(chat.id, currentUser.uid, text);
  };

  const handleBlock = async () => {
    if (!otherUserId) return;
    if (iBlockedOther) {
      await unblockUser(currentUser.uid, otherUserId);
    } else {
      // Using a simple confirm for now, but in a real app we'd use a custom modal
      if (window.confirm(`Are you sure you want to block ${otherUser?.displayName || 'this user'}?`)) {
        await blockUser(currentUser.uid, otherUserId);
      }
    }
  };

  return (
    <div className="flex flex-col h-full bg-zinc-950 border border-zinc-800 rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-zinc-800 bg-zinc-900/50 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center overflow-hidden border border-zinc-700">
            {otherUser?.photoURL ? (
              <img src={otherUser.photoURL} alt={otherUser.displayName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <UserIcon className="w-5 h-5 text-zinc-500" />
            )}
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">{otherUser?.displayName || 'Loading...'}</h3>
            <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-mono">{otherUser?.role}</p>
          </div>
        </div>

        {otherUserId && (
          <button
            onClick={handleBlock}
            className={`p-2 px-3 rounded-lg transition-all flex items-center gap-2 text-xs font-bold ${
              iBlockedOther 
                ? 'bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20' 
                : 'bg-red-500/10 text-red-500 hover:bg-red-500/20'
            }`}
          >
            {iBlockedOther ? (
              <><ShieldCheck className="w-4 h-4" /> Unblock</>
            ) : (
              <><ShieldAlert className="w-4 h-4" /> Block</>
            )}
          </button>
        )}
      </div>

      {/* Messages */}
      <div 
        ref={scrollRef}
        className="flex-grow overflow-y-auto p-4 space-y-4 scroll-smooth"
      >
        {messages.length > 0 ? (
          messages.map((msg) => {
            const isMe = msg.senderId === currentUser.uid;
            return (
              <div 
                key={msg.id} 
                className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${
                  isMe 
                    ? 'bg-emerald-600 text-white rounded-tr-none' 
                    : 'bg-zinc-800 text-zinc-200 rounded-tl-none'
                }`}>
                  <p>{msg.text}</p>
                  <p className={`text-[10px] mt-1 ${isMe ? 'text-emerald-200' : 'text-zinc-500'} font-mono`}>
                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            );
          })
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-zinc-600">
            <MessageSquare className="w-12 h-12 mb-4 opacity-20" />
            <p className="text-sm italic">No messages yet. Start the conversation!</p>
          </div>
        )}
      </div>

      {/* Input */}
      <form onSubmit={handleSendMessage} className="p-4 border-t border-zinc-800 bg-zinc-900/30">
        {iBlockedOther || otherBlockedMe ? (
          <div className="bg-zinc-800/50 border border-zinc-700 rounded-full px-5 py-3 text-sm text-zinc-500 text-center italic">
            {iBlockedOther ? 'You have blocked this user' : 'This user has blocked you'}
          </div>
        ) : (
          <div className="relative">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type a message..."
              className="w-full bg-zinc-800 border border-zinc-700 rounded-full px-5 py-3 pr-12 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500/50 transition-colors"
            />
            <button
              type="submit"
              disabled={!newMessage.trim()}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-emerald-500 text-white rounded-full hover:bg-emerald-400 disabled:opacity-50 disabled:hover:bg-emerald-500 transition-all"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
