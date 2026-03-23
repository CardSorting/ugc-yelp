import React from 'react';
import { motion } from 'motion/react';
import { ExternalLink, PlayCircle } from 'lucide-react';

const examples = [
  {
    id: '1',
    title: 'Cafe Lumos',
    category: 'Restaurant',
    imageUrl: 'https://picsum.photos/seed/cafe/800/1000',
    description: 'Authentic morning routine reel that drove 300+ new customers in 2 weeks.'
  },
  {
    id: '2',
    title: 'Iron Peak Gym',
    category: 'Fitness',
    imageUrl: 'https://picsum.photos/seed/gym/800/1000',
    description: 'Real member transformation stories shared through raw, unedited video.'
  },
  {
    id: '3',
    title: 'Bloom Boutique',
    category: 'Retail',
    imageUrl: 'https://picsum.photos/seed/boutique/800/1000',
    description: 'Try-on haul by local fashion influencers showcasing the new spring collection.'
  },
  {
    id: '4',
    title: 'The Groomer',
    category: 'Pet Services',
    imageUrl: 'https://picsum.photos/seed/pet/800/1000',
    description: 'Satisfying grooming process videos that went viral on local TikTok.'
  }
];

export default function UGCShowcase() {
  return (
    <section id="showcase" className="py-24 bg-zinc-950 border-t border-zinc-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-5xl sm:text-7xl uppercase tracking-tighter mb-6">
              Content that <span className="text-emerald-500">Converts</span>
            </h2>
            <p className="text-zinc-400 text-lg">
              We don't just make videos. We create social proof that builds trust and drives foot traffic to your local storefront.
            </p>
          </div>
          <div className="flex space-x-4">
            <div className="bg-zinc-900 border border-zinc-800 px-6 py-4 rounded-2xl">
              <div className="text-3xl font-display text-white">84%</div>
              <div className="text-xs font-mono text-zinc-500 uppercase tracking-wider">Higher CTR</div>
            </div>
            <div className="bg-zinc-900 border border-zinc-800 px-6 py-4 rounded-2xl">
              <div className="text-3xl font-display text-white">3.2x</div>
              <div className="text-xs font-mono text-zinc-500 uppercase tracking-wider">ROI Average</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {examples.map((example, index) => (
            <motion.div
              key={example.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              viewport={{ once: true }}
              className="group relative bg-zinc-900 rounded-3xl overflow-hidden border border-zinc-800 hover:border-emerald-500/50 transition-all duration-500"
            >
              <div className="aspect-[3/4] relative overflow-hidden">
                <img 
                  src={example.imageUrl} 
                  alt={example.title}
                  className="w-full h-full object-cover grayscale group-hover:grayscale-0 group-hover:scale-110 transition-all duration-700"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-transparent opacity-60 group-hover:opacity-80 transition-opacity" />
                
                <div className="absolute top-4 left-4">
                  <span className="bg-zinc-950/80 backdrop-blur-md text-zinc-300 text-[10px] font-mono uppercase tracking-widest px-3 py-1 rounded-full border border-zinc-800">
                    {example.category}
                  </span>
                </div>

                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                  <div className="w-16 h-16 bg-emerald-500 rounded-full flex items-center justify-center shadow-2xl shadow-emerald-500/40 transform scale-50 group-hover:scale-100 transition-transform duration-500">
                    <PlayCircle className="w-8 h-8 text-white fill-white" />
                  </div>
                </div>
              </div>

              <div className="p-6">
                <h3 className="text-xl font-bold text-white mb-2 group-hover:text-emerald-400 transition-colors">{example.title}</h3>
                <p className="text-sm text-zinc-400 leading-relaxed line-clamp-2">
                  {example.description}
                </p>
                <div className="mt-4 pt-4 border-t border-zinc-800 flex items-center justify-between">
                  <span className="text-[10px] font-mono text-zinc-500 uppercase">View Campaign</span>
                  <ExternalLink className="w-4 h-4 text-zinc-600 group-hover:text-emerald-500 transition-colors" />
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
