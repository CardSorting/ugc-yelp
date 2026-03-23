import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Star, Video, Image as ImageIcon, Search, CheckCircle2, AlertCircle } from 'lucide-react';
import { getBusinesses, createVideoReview } from '../firebaseService';
import { User, VideoReview } from '../types';

interface PostReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  creatorId: string;
}

export default function PostReviewModal({ isOpen, onClose, creatorId }: PostReviewModalProps) {
  const [businesses, setBusinesses] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const [formData, setFormData] = useState({
    businessId: '',
    videoUrl: '',
    thumbnailUrl: '',
    rating: 5,
    comment: ''
  });

  useEffect(() => {
    if (isOpen) {
      fetchBusinesses();
    }
  }, [isOpen]);

  const fetchBusinesses = async () => {
    setLoading(true);
    try {
      const data = await getBusinesses();
      setBusinesses(data);
    } catch (err) {
      console.error('Failed to fetch businesses:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredBusinesses = businesses.filter(b => 
    b.displayName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    b.city?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.businessId) {
      setError('Please select a business to review.');
      return;
    }
    if (!formData.videoUrl) {
      setError('Please provide a video URL.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await createVideoReview({
        ...formData,
        creatorId
      });
      setSuccess(true);
      setTimeout(() => {
        onClose();
        setSuccess(false);
        setFormData({
          businessId: '',
          videoUrl: '',
          thumbnailUrl: '',
          rating: 5,
          comment: ''
        });
      }, 2000);
    } catch (err) {
      console.error('Failed to post review:', err);
      setError('Failed to post review. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-zinc-950/80 backdrop-blur-sm"
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden shadow-2xl"
          >
            <div className="p-8 border-b border-zinc-800 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-white">Post Video Review</h2>
                <p className="text-zinc-500 text-sm">Share your experience with a local business.</p>
              </div>
              <button 
                onClick={onClose}
                className="p-2 hover:bg-zinc-800 rounded-full text-zinc-400 hover:text-white transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-8 max-h-[70vh] overflow-y-auto custom-scrollbar">
              {success ? (
                <div className="text-center py-12">
                  <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                    <CheckCircle2 className="w-10 h-10 text-emerald-500" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-2">Review Posted!</h3>
                  <p className="text-zinc-400">Your video review has been successfully shared.</p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                  {error && (
                    <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center space-x-3 text-red-500 text-sm">
                      <AlertCircle className="w-5 h-5 flex-shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  {/* Business Selection */}
                  <div className="space-y-3">
                    <label className="text-sm font-bold uppercase tracking-widest text-zinc-500">Select Business</label>
                    <div className="relative">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                      <input
                        type="text"
                        placeholder="Search local businesses..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl py-4 pl-12 pr-4 text-white focus:outline-none focus:border-emerald-500 transition-colors"
                      />
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 max-h-48 overflow-y-auto custom-scrollbar p-1">
                      {loading ? (
                        <div className="col-span-2 text-center py-4 text-zinc-500">Loading businesses...</div>
                      ) : filteredBusinesses.length === 0 ? (
                        <div className="col-span-2 text-center py-4 text-zinc-500">No businesses found.</div>
                      ) : (
                        filteredBusinesses.map((business) => (
                          <button
                            key={business.uid}
                            type="button"
                            onClick={() => setFormData(prev => ({ ...prev, businessId: business.uid }))}
                            className={`flex items-center space-x-3 p-3 rounded-2xl border transition-all text-left ${
                              formData.businessId === business.uid
                                ? 'bg-emerald-500/10 border-emerald-500 text-white'
                                : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                            }`}
                          >
                            <img 
                              src={business.photoURL || `https://picsum.photos/seed/${business.uid}/100/100`} 
                              alt={business.displayName}
                              className="w-10 h-10 rounded-xl object-cover"
                            />
                            <div className="min-w-0">
                              <div className="font-bold truncate">{business.displayName}</div>
                              <div className="text-[10px] uppercase tracking-wider opacity-60">{business.city || 'Local'}</div>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Video & Thumbnail URLs */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <label className="text-sm font-bold uppercase tracking-widest text-zinc-500">Video URL</label>
                      <div className="relative">
                        <Video className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                        <input
                          type="url"
                          placeholder="https://..."
                          required
                          value={formData.videoUrl}
                          onChange={(e) => setFormData(prev => ({ ...prev, videoUrl: e.target.value }))}
                          className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl py-4 pl-12 pr-4 text-white focus:outline-none focus:border-emerald-500 transition-colors"
                        />
                      </div>
                    </div>
                    <div className="space-y-3">
                      <label className="text-sm font-bold uppercase tracking-widest text-zinc-500">Thumbnail URL</label>
                      <div className="relative">
                        <ImageIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
                        <input
                          type="url"
                          placeholder="https://..."
                          value={formData.thumbnailUrl}
                          onChange={(e) => setFormData(prev => ({ ...prev, thumbnailUrl: e.target.value }))}
                          className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl py-4 pl-12 pr-4 text-white focus:outline-none focus:border-emerald-500 transition-colors"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Rating */}
                  <div className="space-y-3">
                    <label className="text-sm font-bold uppercase tracking-widest text-zinc-500">Rating</label>
                    <div className="flex items-center space-x-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setFormData(prev => ({ ...prev, rating: star }))}
                          className="p-1 transition-transform hover:scale-110"
                        >
                          <Star 
                            className={`w-8 h-8 ${
                              star <= formData.rating 
                                ? 'fill-amber-500 text-amber-500' 
                                : 'text-zinc-700'
                            }`} 
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Comment */}
                  <div className="space-y-3">
                    <label className="text-sm font-bold uppercase tracking-widest text-zinc-500">Your Review</label>
                    <textarea
                      placeholder="What did you think of this business?"
                      rows={4}
                      value={formData.comment}
                      onChange={(e) => setFormData(prev => ({ ...prev, comment: e.target.value }))}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl p-4 text-white focus:outline-none focus:border-emerald-500 transition-colors resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white py-5 rounded-2xl font-bold text-lg transition-all shadow-lg shadow-emerald-900/20"
                  >
                    {submitting ? 'Posting Review...' : 'Post Review'}
                  </button>
                </form>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
