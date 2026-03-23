import { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { auth } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { subscribeToUser } from '../firebaseService';
import { User } from '../types';

export default function DashboardRedirect() {
  const [user, setUser] = useState(auth.currentUser);
  const [userData, setUserData] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (!u) setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (user) {
      const unsubscribe = subscribeToUser(user.uid, (data) => {
        setUserData(data);
        setLoading(false);
      });
      return () => unsubscribe();
    }
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (userData?.role === 'admin') {
    return <Navigate to="/admin" replace />;
  }

  if (userData?.role === 'creator') {
    return <Navigate to="/creator-dashboard" replace />;
  }

  return <Navigate to="/dashboard" replace />;
}
