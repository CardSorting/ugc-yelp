import React, { useState, useEffect } from 'react';
import Hero from '../components/Hero';
import UGCShowcase from '../components/UGCShowcase';
import VideoReviewFeed from '../components/VideoReviewFeed';
import LeadForm from '../components/LeadForm';
import { motion } from 'motion/react';
import { auth } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { subscribeToUser } from '../firebaseService';
import { User } from '../types';
import { Link } from 'react-router-dom';
import { LayoutDashboard, ArrowRight } from 'lucide-react';

export default function HomePage() {
  const [user, setUser] = useState(auth.currentUser);
  const [userData, setUserData] = useState<User | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (user) {
      const unsubscribe = subscribeToUser(user.uid, setUserData);
      return () => unsubscribe();
    }
  }, [user]);

  return (
    <>
      <Hero />
      
      {user && (
        <section className="py-8 bg-zinc-900 border-b border-zinc-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-6 flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center text-emerald-500">
                  <LayoutDashboard className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Welcome back, {user.displayName}</h3>
                  <p className="text-zinc-500 text-sm">You are logged in as a <span className="text-emerald-500 font-bold uppercase tracking-widest text-[10px]">{userData?.role || 'Client'}</span></p>
                </div>
              </div>
              <Link 
                to="/dashboard-redirect"
                className="flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 rounded-xl font-bold transition-all group"
              >
                <span>Go to your Dashboard</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>
        </section>
      )}
      <section className="py-12 bg-zinc-950 border-y border-zinc-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-center text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-600 mb-8">Trusted by local legends in your city</p>
          <div className="flex flex-wrap justify-center items-center gap-8 sm:gap-16 opacity-30 grayscale contrast-125">
            {['LOCAL BITES', 'IRON CORE', 'VELVET RETAIL', 'PET PALACE', 'URBAN BREW'].map((brand) => (
              <span key={brand} className="font-display text-2xl sm:text-3xl tracking-tighter text-white">{brand}</span>
            ))}
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section id="services" className="py-24 bg-zinc-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="p-8 bg-zinc-900/50 border border-zinc-800 rounded-[32px] hover:border-emerald-500/30 transition-colors"
            >
              <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-6">
                <span className="text-2xl">📸</span>
              </div>
              <h3 className="text-2xl font-bold mb-4">UGC Production</h3>
              <p className="text-zinc-500 leading-relaxed">
                High-quality, relatable content created by real people in your community. No models, no studios, just authenticity.
              </p>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              viewport={{ once: true }}
              className="p-8 bg-zinc-900/50 border border-zinc-800 rounded-[32px] hover:border-emerald-500/30 transition-colors"
            >
              <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-6">
                <span className="text-2xl">📈</span>
              </div>
              <h3 className="text-2xl font-bold mb-4">Ad Management</h3>
              <p className="text-zinc-500 leading-relaxed">
                We run your UGC as "Spark Ads" or "Whitelisted Content" to target local customers within a 5-mile radius of your store.
              </p>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              viewport={{ once: true }}
              className="p-8 bg-zinc-900/50 border border-zinc-800 rounded-[32px] hover:border-emerald-500/30 transition-colors"
            >
              <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-6">
                <span className="text-2xl">🤝</span>
              </div>
              <h3 className="text-2xl font-bold mb-4">Creator Sourcing</h3>
              <p className="text-zinc-500 leading-relaxed">
                We handle the vetting, contracting, and briefing of local creators so you can focus on running your business.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      <UGCShowcase />
      <VideoReviewFeed />
      
      {/* Social Proof Banner */}
      <section className="py-12 bg-emerald-600 overflow-hidden">
        <div className="flex whitespace-nowrap animate-marquee">
          {[...Array(10)].map((_, i) => (
            <span key={i} className="font-display text-4xl sm:text-6xl text-white uppercase tracking-tighter mx-8">
              Authentic Growth • Local Impact • Real Results • UGC LOCAL • 
            </span>
          ))}
        </div>
      </section>

      <LeadForm />
    </>
  );
}
