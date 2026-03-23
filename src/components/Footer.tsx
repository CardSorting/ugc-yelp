import React from 'react';
import { Instagram, Twitter, Linkedin, Github } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-zinc-950 pt-24 pb-12 border-t border-zinc-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
          <div className="col-span-1 md:col-span-2">
            <span className="font-display text-3xl tracking-tighter text-emerald-500 mb-6 block">UGC LOCAL</span>
            <p className="text-zinc-500 max-w-sm leading-relaxed mb-8">
              The specialized marketing agency helping local businesses thrive in the creator economy. Authentic content, real results.
            </p>
            <div className="flex space-x-6">
              <a href="#" className="text-zinc-600 hover:text-white transition-colors"><Instagram className="w-5 h-5" /></a>
              <a href="#" className="text-zinc-600 hover:text-white transition-colors"><Twitter className="w-5 h-5" /></a>
              <a href="#" className="text-zinc-600 hover:text-white transition-colors"><Linkedin className="w-5 h-5" /></a>
            </div>
          </div>
          
          <div>
            <h4 className="text-xs font-mono uppercase tracking-widest text-zinc-400 mb-6">Navigation</h4>
            <ul className="space-y-4">
              <li><a href="#showcase" className="text-zinc-500 hover:text-white transition-colors">Showcase</a></li>
              <li><a href="#services" className="text-zinc-500 hover:text-white transition-colors">Services</a></li>
              <li><a href="#contact" className="text-zinc-500 hover:text-white transition-colors">Contact</a></li>
              <li><a href="#" className="text-zinc-500 hover:text-white transition-colors">Creator Portal</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-mono uppercase tracking-widest text-zinc-400 mb-6">Legal</h4>
            <ul className="space-y-4">
              <li><a href="#" className="text-zinc-500 hover:text-white transition-colors">Privacy Policy</a></li>
              <li><a href="#" className="text-zinc-500 hover:text-white transition-colors">Terms of Service</a></li>
              <li><a href="#" className="text-zinc-500 hover:text-white transition-colors">Cookie Policy</a></li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-zinc-900 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-zinc-600 text-xs font-mono">
            © {new Date().getFullYear()} UGC LOCAL AGENCY. ALL RIGHTS RESERVED.
          </p>
          <p className="text-zinc-600 text-xs font-mono">
            DESIGNED FOR LOCAL IMPACT
          </p>
        </div>
      </div>
    </footer>
  );
}
