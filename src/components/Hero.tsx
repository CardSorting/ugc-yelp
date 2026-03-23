import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Play, Star } from 'lucide-react';

export default function Hero() {
  return (
    <section className="relative min-h-screen flex items-center justify-center pt-20 overflow-hidden">
      {/* Background elements */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-emerald-600/20 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-[120px] animate-pulse delay-700" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="inline-flex items-center space-x-2 bg-zinc-900/50 border border-zinc-800 px-4 py-2 rounded-full mb-8"
        >
          <Star className="w-4 h-4 text-emerald-500 fill-emerald-500" />
          <span className="text-xs font-mono uppercase tracking-widest text-zinc-400">The #1 UGC Agency for Local Businesses</span>
        </motion.div>

        <div className="relative mb-12">
          <h1 className="font-display text-[12vw] sm:text-[10vw] leading-[0.85] tracking-tighter uppercase text-white animate-slam">
            Authentic<br />
            <span className="text-emerald-500">Growth</span>
          </h1>
          <div className="absolute -top-4 -right-4 sm:top-0 sm:right-10 transform rotate-12 hidden sm:block">
            <div className="bg-zinc-100 text-zinc-950 px-4 py-2 rounded-lg font-mono text-xs font-bold shadow-2xl">
              NO MORE STOCK PHOTOS
            </div>
          </div>
        </div>

        <motion.p 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8, duration: 1 }}
          className="max-w-2xl mx-auto text-zinc-400 text-lg sm:text-xl mb-12 leading-relaxed"
        >
          We connect local restaurants, gyms, and retail stores with creators who tell your story through real, relatable content that converts.
        </motion.p>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1, duration: 0.6 }}
          className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-6"
        >
          <a 
            href="#contact" 
            className="group flex items-center space-x-3 bg-zinc-50 text-zinc-950 px-8 py-4 rounded-xl font-bold text-lg hover:bg-emerald-500 hover:text-white transition-all duration-300"
          >
            <span>Scale Your Business</span>
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </a>
          
          <button className="flex items-center space-x-3 text-zinc-400 hover:text-white transition-colors py-4 px-6">
            <div className="w-10 h-10 rounded-full border border-zinc-800 flex items-center justify-center group-hover:border-white transition-colors">
              <Play className="w-4 h-4 fill-current" />
            </div>
            <span className="font-semibold">Watch Our Reel</span>
          </button>
        </motion.div>
      </div>
      
      {/* Decorative scroll indicator */}
      <motion.div 
        animate={{ y: [0, 10, 0] }}
        transition={{ repeat: Infinity, duration: 2 }}
        className="absolute bottom-10 left-1/2 -translate-x-1/2 text-zinc-600"
      >
        <div className="w-px h-12 bg-gradient-to-b from-zinc-800 to-transparent mx-auto" />
      </motion.div>
    </section>
  );
}
