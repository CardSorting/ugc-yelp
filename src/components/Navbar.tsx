import { useState, useEffect } from 'react';
import { auth, onAuthStateChanged } from '../firebase';
import { signIn, logout, subscribeToUser } from '../firebaseService';
import { LogIn, LogOut, User as UserIcon, Menu, X, LayoutDashboard, Bell, MessageSquare } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Link, useLocation } from 'react-router-dom';
import { User } from '../types';
import NotificationBell from './NotificationBell';

export default function Navbar() {
  const [user, setUser] = useState(auth.currentUser);
  const [userData, setUserData] = useState<User | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();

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
    } else {
      setUserData(null);
    }
  }, [user]);

  const isHome = location.pathname === '/';

  const navLinks = [
    { name: 'Showcase', path: isHome ? '#showcase' : '/#showcase', type: 'anchor' },
    { name: 'Services', path: isHome ? '#services' : '/#services', type: 'anchor' },
    { name: 'Creators', path: '/creators', type: 'link' },
    { name: 'Marketplace', path: '/marketplace', type: 'link' },
  ];

  const dashboardPath = '/dashboard-redirect';

  const dashboardLabel = userData?.role === 'admin' 
    ? 'Admin' 
    : userData?.role === 'creator' 
      ? 'Creator' 
      : 'Client';

  const roleColor = userData?.role === 'admin' 
    ? 'text-red-500 bg-red-500/10 border-red-500/20' 
    : userData?.role === 'creator' 
      ? 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20' 
      : 'text-blue-500 bg-blue-500/10 border-blue-500/20';

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-zinc-950/80 backdrop-blur-md border-b border-zinc-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <Link to="/" className="font-display text-2xl tracking-tighter text-emerald-500">UGC LOCAL</Link>
          </div>
          
          <div className="hidden md:flex items-center space-x-8">
            {navLinks.map((link) => (
              link.type === 'link' ? (
                <Link 
                  key={link.name} 
                  to={link.path} 
                  className="text-sm font-medium text-zinc-400 hover:text-white transition-colors"
                >
                  {link.name}
                </Link>
              ) : (
                <a 
                  key={link.name} 
                  href={link.path} 
                  className="text-sm font-medium text-zinc-400 hover:text-white transition-colors"
                >
                  {link.name}
                </a>
              )
            ))}
            
            {user ? (
              <div className="flex items-center space-x-4">
                <Link 
                  to="/messages"
                  className="p-2 text-zinc-400 hover:text-white transition-colors"
                  title="Messages"
                >
                  <MessageSquare className="w-5 h-5" />
                </Link>
                <NotificationBell uid={user.uid} />
                <Link 
                  to={dashboardPath}
                  className="flex items-center space-x-2 bg-zinc-900 px-3 py-1.5 rounded-full border border-zinc-800 hover:border-emerald-500/50 transition-colors"
                >
                  {user.photoURL ? (
                    <img src={user.photoURL} alt={user.displayName || ''} className="w-6 h-6 rounded-full" referrerPolicy="no-referrer" />
                  ) : (
                    <UserIcon className="w-4 h-4 text-zinc-500" />
                  )}
                  <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full border ${roleColor}`}>
                    {dashboardLabel}
                  </span>
                </Link>
                <button 
                  onClick={logout}
                  className="p-2 text-zinc-400 hover:text-white transition-colors"
                  title="Logout"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
                <button 
                  onClick={signIn}
                  className="flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-all shadow-lg shadow-emerald-900/20"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Login</span>
                </button>
            )}
          </div>

          <div className="md:hidden">
            <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="text-zinc-400 hover:text-white">
              {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="md:hidden bg-zinc-900 border-b border-zinc-800 px-4 py-6 space-y-4"
          >
            {navLinks.map((link) => (
              link.type === 'link' ? (
                <Link 
                  key={link.name} 
                  to={link.path} 
                  onClick={() => setIsMenuOpen(false)}
                  className="block text-lg font-medium text-zinc-300"
                >
                  {link.name}
                </Link>
              ) : (
                <a 
                  key={link.name} 
                  href={link.path} 
                  onClick={() => setIsMenuOpen(false)}
                  className="block text-lg font-medium text-zinc-300"
                >
                  {link.name}
                </a>
              )
            ))}
            <div className="pt-4 border-t border-zinc-800">
              {user ? (
                <div className="space-y-4">
                  <Link 
                    to="/messages"
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center space-x-2 text-zinc-300"
                  >
                    <MessageSquare className="w-5 h-5" />
                    <span>Messages</span>
                  </Link>
                  <Link 
                    to={dashboardPath} 
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center space-x-2 text-zinc-300"
                  >
                    <LayoutDashboard className="w-5 h-5" />
                    <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full border ${roleColor}`}>
                      {dashboardLabel} Dashboard
                    </span>
                  </Link>
                  <button onClick={() => { logout(); setIsMenuOpen(false); }} className="flex items-center space-x-2 text-zinc-300">
                    <LogOut className="w-5 h-5" />
                    <span>Logout</span>
                  </button>
                </div>
              ) : (
                <button onClick={() => { signIn(); setIsMenuOpen(false); }} className="flex items-center space-x-2 text-emerald-500 font-semibold">
                  <LogIn className="w-5 h-5" />
                  <span>Login</span>
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}

