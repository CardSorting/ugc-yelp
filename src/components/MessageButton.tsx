import { useState, useEffect } from 'react';
import { MessageSquare, Loader2, ShieldAlert } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getOrCreateChat, isUserBlocked } from '../firebaseService';

interface MessageButtonProps {
  recipientId: string;
  currentUserId: string;
  briefId?: string;
  className?: string;
  label?: string;
}

export default function MessageButton({ recipientId, currentUserId, briefId, className = '', label = 'Message' }: MessageButtonProps) {
  const [loading, setLoading] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (currentUserId && recipientId && currentUserId !== recipientId) {
      isUserBlocked(recipientId, currentUserId).then(setIsBlocked);
    }
  }, [currentUserId, recipientId]);

  const handleMessage = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (recipientId === currentUserId || isBlocked) return;

    setLoading(true);
    try {
      const chatId = await getOrCreateChat([currentUserId, recipientId], briefId);
      if (chatId) {
        navigate(`/messages?chatId=${chatId}`);
      }
    } catch (error) {
      console.error('Error creating chat:', error);
    } finally {
      setLoading(false);
    }
  };

  if (recipientId === currentUserId) return null;

  if (isBlocked) {
    return (
      <div className={`flex items-center justify-center gap-2 px-4 py-2 bg-zinc-900/50 text-zinc-600 rounded-full border border-zinc-800 cursor-not-allowed ${className}`}>
        <ShieldAlert className="w-4 h-4" />
        <span className="text-sm font-semibold">Blocked</span>
      </div>
    );
  }

  return (
    <button
      onClick={handleMessage}
      disabled={loading}
      className={`flex items-center justify-center gap-2 px-4 py-2 bg-zinc-800 text-white rounded-full border border-zinc-700 hover:border-emerald-500/50 transition-all disabled:opacity-50 ${className}`}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <MessageSquare className="w-4 h-4" />
      )}
      <span className="text-sm font-semibold">{label}</span>
    </button>
  );
}
