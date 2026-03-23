import React from 'react';
import { motion } from 'motion/react';
import { Star } from 'lucide-react';
import CreatorApplicationForm from '../components/CreatorApplicationForm';

export default function ApplyPage() {
  return (
    <div className="pt-32 pb-24 min-h-screen bg-zinc-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center space-x-2 bg-emerald-500/10 border border-emerald-500/20 px-4 py-2 rounded-full mb-8"
          >
            <Star className="w-4 h-4 text-emerald-500 fill-emerald-500" />
            <span className="text-xs font-mono uppercase tracking-widest text-emerald-500">Join the Network</span>
          </motion.div>
          <h1 className="font-display text-5xl sm:text-7xl uppercase tracking-tighter mb-6">
            Creator <span className="text-emerald-500">Application</span>
          </h1>
          <p className="text-zinc-400 text-xl max-w-2xl mx-auto">
            Show us what you've got. We're looking for authentic storytellers who can bring local brands to life.
          </p>
        </div>

        <CreatorApplicationForm />
      </div>
    </div>
  );
}
