import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Star, X, User as UserIcon } from 'lucide-react';
import { VideoReview, User } from '../types';
import { getUser } from '../firebaseService';

interface VideoReviewCardProps {
  review: VideoReview;
}

export default function VideoReviewCard({ review }: VideoReviewCardProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [creator, setCreator] = useState<User | null>(null);
  const [business, setBusiness] = useState<User | null>(null);

  React.useEffect(() => {
    const fetchUsers = async () => {
      const [creatorData, businessData] = await Promise.all([
        getUser(review.creatorId),
        getUser(review.businessId)
      ]);
      setCreator(creatorData);
      setBusiness(businessData);
    };
    fetchUsers();
  }, [review.creatorId, review.businessId]);

  return (
    <>
      <motion.div
        layoutId={`review-${review.id}`}
        onClick={() => setIsOpen(true)}
        className="group relative bg-zinc-900 rounded-3xl overflow-hidden border border-zinc-800 hover:border-emerald-500/50 transition-all duration-500 cursor-pointer"
      >
        <div className="aspect-[9/16] relative overflow-hidden">
          <img 
            src={review.thumbnailUrl} 
            alt={business?.displayName || 'Business'}
            className="w-full h-full object-cover grayscale group-hover:grayscale-0 group-hover:scale-110 transition-all duration-700"
            referrerPolicy="no-referrer"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-transparent opacity-60 group-hover:opacity-80 transition-opacity" />
          
          <div className="absolute top-4 left-4 flex items-center gap-2">
            <div className="bg-zinc-950/80 backdrop-blur-md px-3 py-1 rounded-full border border-zinc-800 flex items-center gap-1">
              <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
              <span className="text-white text-[10px] font-bold">{review.rating.toFixed(1)}</span>
            </div>
          </div>

          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-12 h-12 bg-white/10 backdrop-blur-md rounded-full flex items-center justify-center border border-white/20 group-hover:bg-emerald-500 group-hover:border-emerald-400 transition-all duration-500">
              <Play className="w-5 h-5 text-white fill-white ml-1" />
            </div>
          </div>

          <div className="absolute bottom-4 left-4 right-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-6 h-6 rounded-full overflow-hidden border border-zinc-700">
                {creator?.photoURL ? (
                  <img src={creator.photoURL} alt={creator.displayName} className="w-full h-full object-cover" referrerPolicy="no-referrer" loading="lazy" />
                ) : (
                  <div className="w-full h-full bg-zinc-800 flex items-center justify-center">
                    <UserIcon className="w-3 h-3 text-zinc-500" />
                  </div>
                )}
              </div>
              <span className="text-xs font-medium text-white truncate">{creator?.displayName || 'Creator'}</span>
            </div>
            <h4 className="text-sm font-bold text-white line-clamp-1">{business?.displayName || 'Business'}</h4>
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="absolute inset-0 bg-zinc-950/90 backdrop-blur-xl"
            />
            
            <motion.div
              layoutId={`review-${review.id}`}
              className="relative w-full max-w-4xl bg-zinc-900 rounded-[2rem] overflow-hidden border border-zinc-800 shadow-2xl flex flex-col md:flex-row aspect-video md:aspect-auto"
            >
              <button 
                onClick={() => setIsOpen(false)}
                className="absolute top-6 right-6 z-10 p-2 bg-zinc-950/50 hover:bg-zinc-950 rounded-full text-zinc-400 hover:text-white transition-all"
              >
                <X className="w-6 h-6" />
              </button>

              <div className="flex-1 bg-black relative">
                <video 
                  src={review.videoUrl} 
                  controls 
                  autoPlay 
                  preload="none"
                  className="w-full h-full object-contain"
                />
              </div>

              <div className="w-full md:w-80 p-8 flex flex-col border-l border-zinc-800">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-12 h-12 rounded-2xl overflow-hidden border border-zinc-700">
                    {business?.photoURL ? (
                      <img src={business.photoURL} alt={business.displayName} className="w-full h-full object-cover" referrerPolicy="no-referrer" loading="lazy" />
                    ) : (
                      <div className="w-full h-full bg-zinc-800 flex items-center justify-center">
                        <UserIcon className="w-6 h-6 text-zinc-500" />
                      </div>
                    )}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white leading-tight">{business?.displayName}</h3>
                    <p className="text-xs text-zinc-500 font-mono uppercase tracking-wider">{business?.city}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1 mb-4">
                  {[...Array(5)].map((_, i) => (
                    <Star 
                      key={i} 
                      className={`w-4 h-4 ${i < review.rating ? 'text-yellow-500 fill-yellow-500' : 'text-zinc-700'}`} 
                    />
                  ))}
                  <span className="ml-2 text-sm font-bold text-white">{review.rating.toFixed(1)}</span>
                </div>

                <div className="flex-grow overflow-y-auto mb-6">
                  <p className="text-zinc-400 text-sm leading-relaxed italic">
                    "{review.comment}"
                  </p>
                </div>

                <div className="pt-6 border-t border-zinc-800">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full overflow-hidden border border-zinc-700">
                      {creator?.photoURL ? (
                        <img src={creator.photoURL} alt={creator.displayName} className="w-full h-full object-cover" referrerPolicy="no-referrer" loading="lazy" />
                      ) : (
                        <div className="w-full h-full bg-zinc-800 flex items-center justify-center">
                          <UserIcon className="w-5 h-5 text-zinc-500" />
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="text-xs text-zinc-500 uppercase tracking-widest font-mono">Reviewed by</p>
                      <p className="text-sm font-bold text-white">{creator?.displayName}</p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
