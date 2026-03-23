import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { auth } from '../firebase';
import { subscribeToUser, getUserChats } from '../firebaseService';
import { Chat, User } from '../types';
import ChatWindow from '../components/ChatWindow';
import { MessageSquare, User as UserIcon, Search, ArrowLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

function ChatListItem({ chat, currentUser, isSelected, onClick }: { chat: Chat, currentUser: User, isSelected: boolean, onClick: () => void }) {
  const [otherUser, setOtherUser] = useState<User | null>(null);
  const otherUserId = chat.participants.find(id => id !== currentUser.uid);

  useEffect(() => {
    if (otherUserId) {
      const unsubscribe = subscribeToUser(otherUserId, setOtherUser);
      return () => unsubscribe();
    }
  }, [otherUserId]);

  return (
    <button
      onClick={onClick}
      className={`w-full p-4 flex items-center gap-3 hover:bg-zinc-800/50 transition-colors text-left ${isSelected ? 'bg-zinc-800/50 border-r-2 border-emerald-500' : ''}`}
    >
      <div className="w-12 h-12 rounded-full bg-zinc-800 flex items-center justify-center border border-zinc-700 flex-shrink-0 overflow-hidden">
        {otherUser?.photoURL ? (
          <img src={otherUser.photoURL} alt={otherUser.displayName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
        ) : (
          <UserIcon className="w-6 h-6 text-zinc-600" />
        )}
      </div>
      <div className="flex-grow min-w-0">
        <div className="flex justify-between items-start mb-1">
          <span className="text-sm font-semibold text-white truncate">
            {otherUser?.displayName || 'Loading...'}
          </span>
          <span className="text-[10px] text-zinc-600 font-mono">
            {new Date(chat.lastMessageAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
          </span>
        </div>
        <p className="text-xs text-zinc-500 truncate">{chat.lastMessage || 'No messages yet'}</p>
      </div>
    </button>
  );
}

export default function MessagesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [user, setUser] = useState<User | null>(null);
  const [chats, setChats] = useState<Chat[]>([]);
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isMobileListVisible, setIsMobileListVisible] = useState(true);

  const chatIdFromUrl = searchParams.get('chatId');

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((u) => {
      if (u) {
        subscribeToUser(u.uid, setUser);
      } else {
        setUser(null);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (user?.uid) {
      const unsubscribe = getUserChats(user.uid, (userChats) => {
        setChats(userChats);
        if (chatIdFromUrl) {
          const chat = userChats.find(c => c.id === chatIdFromUrl);
          if (chat) {
            setSelectedChat(chat);
            setIsMobileListVisible(false);
          }
        }
      });
      return () => unsubscribe();
    }
  }, [user?.uid, chatIdFromUrl]);

  const filteredChats = chats.filter(chat => {
    // In a real app, we'd search by participant names, but we only have UIDs here.
    // We'd need to fetch all participant profiles first.
    return true; 
  });

  const handleSelectChat = (chat: Chat) => {
    setSelectedChat(chat);
    setSearchParams({ chatId: chat.id! });
    setIsMobileListVisible(false);
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <div className="text-center">
          <MessageSquare className="w-16 h-16 text-zinc-800 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Please sign in to view messages</h2>
          <p className="text-zinc-500">Connect with creators and clients directly.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black pt-20 pb-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto h-[calc(100vh-160px)] flex gap-6">
        {/* Chat List */}
        <div className={`w-full lg:w-80 flex-shrink-0 flex flex-col bg-zinc-900/30 border border-zinc-800 rounded-2xl overflow-hidden ${!isMobileListVisible ? 'hidden lg:flex' : 'flex'}`}>
          <div className="p-4 border-b border-zinc-800">
            <h2 className="text-lg font-bold text-white mb-4">Messages</h2>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search messages..."
                className="w-full bg-zinc-800/50 border border-zinc-700 rounded-full pl-10 pr-4 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500/50"
              />
            </div>
          </div>

          <div className="flex-grow overflow-y-auto divide-y divide-zinc-800/50">
            {filteredChats.length > 0 ? (
              filteredChats.map((chat) => (
                <ChatListItem 
                  key={chat.id} 
                  chat={chat} 
                  currentUser={user} 
                  isSelected={selectedChat?.id === chat.id}
                  onClick={() => handleSelectChat(chat)}
                />
              ))
            ) : (
              <div className="p-8 text-center">
                <p className="text-sm text-zinc-600">No conversations found</p>
              </div>
            )}
          </div>
        </div>

        {/* Chat Window */}
        <div className={`flex-grow h-full relative ${isMobileListVisible ? 'hidden lg:block' : 'block'}`}>
          {selectedChat ? (
            <>
              <button 
                onClick={() => setIsMobileListVisible(true)}
                className="lg:hidden absolute top-4 left-4 z-10 p-2 bg-zinc-800 text-white rounded-full border border-zinc-700"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <ChatWindow chat={selectedChat} currentUser={user} />
            </>
          ) : (
            <div className="h-full bg-zinc-900/30 border border-zinc-800 rounded-2xl flex flex-col items-center justify-center text-center p-8">
              <div className="w-20 h-20 bg-zinc-800/50 rounded-full flex items-center justify-center mb-6 border border-zinc-700">
                <MessageSquare className="w-10 h-10 text-zinc-600" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Select a conversation</h3>
              <p className="text-zinc-500 max-w-xs">Choose a chat from the list to start messaging with creators or clients.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
