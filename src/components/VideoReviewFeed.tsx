import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { getRecentVideoReviews } from '../firebaseService';
import { VideoReview } from '../types';
import VideoReviewCard from './VideoReviewCard';
import { Search, MapPin, Filter, PlayCircle } from 'lucide-react';

export default function VideoReviewFeed() {
  const [reviews, setReviews] = useState<VideoReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    const unsubscribe = getRecentVideoReviews((data) => {
      setReviews(data);
      setLoading(false);
    }, 20);
    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="py-24 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <section className="py-24 bg-zinc-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-8">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-emerald-500/10 rounded-2xl flex items-center justify-center border border-emerald-500/20">
                <PlayCircle className="w-5 h-5 text-emerald-500" />
              </div>
              <span className="text-emerald-500 font-mono text-xs uppercase tracking-widest font-bold">Local Buzz</span>
            </div>
            <h2 className="font-display text-5xl sm:text-7xl uppercase tracking-tighter mb-6">
              See it <span className="text-emerald-500">Live</span>
            </h2>
            <p className="text-zinc-400 text-lg">
              Real video reviews from local creators. No filters, no fake reviews—just authentic experiences at your favorite local spots.
            </p>
          </div>

          <div className="flex flex-wrap gap-4">
            <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 group-focus-within:text-emerald-500 transition-colors" />
              <input 
                type="text" 
                placeholder="Search spots..." 
                className="bg-zinc-900 border border-zinc-800 rounded-2xl pl-12 pr-6 py-4 text-sm text-white focus:outline-none focus:border-emerald-500/50 transition-all w-full sm:w-64"
              />
            </div>
            <button className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl text-zinc-400 hover:text-white hover:border-zinc-700 transition-all">
              <MapPin className="w-5 h-5" />
            </button>
            <button className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl text-zinc-400 hover:text-white hover:border-zinc-700 transition-all">
              <Filter className="w-5 h-5" />
            </button>
          </div>
        </div>

        {reviews.length === 0 ? (
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-[2rem] p-12 text-center">
            <p className="text-zinc-500 font-mono uppercase tracking-widest">No video reviews yet. Be the first to post one!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {reviews.map((review, index) => (
              <motion.div
                key={review.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                viewport={{ once: true }}
              >
                <VideoReviewCard review={review} />
              </motion.div>
            ))}
          </div>
        )}

        <div className="mt-16 text-center">
          <button className="bg-emerald-500 hover:bg-emerald-400 text-black font-bold px-8 py-4 rounded-2xl transition-all transform hover:scale-105 active:scale-95">
            Load More Reviews
          </button>
        </div>
      </div>
    </section>
  );
}
