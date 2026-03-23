import React from 'react';
import { motion } from 'motion/react';
import { Camera, DollarSign, Zap, Star } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function CreatorsPage() {
  return (
    <div className="pt-32 pb-24 min-h-screen bg-zinc-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center space-x-2 bg-emerald-500/10 border border-emerald-500/20 px-4 py-2 rounded-full mb-8"
          >
            <Star className="w-4 h-4 text-emerald-500 fill-emerald-500" />
            <span className="text-xs font-mono uppercase tracking-widest text-emerald-500">Creator Portal</span>
          </motion.div>
          <h1 className="font-display text-6xl sm:text-8xl uppercase tracking-tighter mb-6">
            Get Paid to <br />
            <span className="text-emerald-500">Create</span>
          </h1>
          <p className="text-zinc-400 text-xl max-w-2xl mx-auto">
            Join our network of local creators and help businesses in your city grow through authentic video content.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-20">
          {[
            {
              icon: <Camera className="w-6 h-6" />,
              title: "Create Content",
              desc: "Film high-quality UGC for local brands you already love."
            },
            {
              icon: <DollarSign className="w-6 h-6" />,
              title: "Get Paid",
              desc: "Earn competitive rates for every approved video you produce."
            },
            {
              icon: <Zap className="w-6 h-6" />,
              title: "Grow Fast",
              desc: "Build your portfolio and work with the best local businesses."
            }
          ].map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              viewport={{ once: true }}
              className="p-8 bg-zinc-900 border border-zinc-800 rounded-[32px] hover:border-emerald-500/30 transition-all"
            >
              <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-6 text-emerald-500">
                {item.icon}
              </div>
              <h3 className="text-2xl font-bold mb-4">{item.title}</h3>
              <p className="text-zinc-500 leading-relaxed">{item.desc}</p>
            </motion.div>
          ))}
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-[40px] p-8 sm:p-16 text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-emerald-500" />
          <h2 className="font-display text-4xl sm:text-6xl uppercase tracking-tighter mb-8">Ready to start?</h2>
          <Link 
            to="/apply"
            className="inline-block bg-emerald-600 hover:bg-emerald-500 text-white px-12 py-5 rounded-2xl font-bold text-xl transition-all shadow-xl shadow-emerald-900/20"
          >
            Apply as a Creator
          </Link>
        </div>
      </div>
    </div>
  );
}
