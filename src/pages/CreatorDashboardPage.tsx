import { useState, useEffect, useMemo } from 'react';
import { auth, db } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { motion, AnimatePresence } from 'motion/react';
import { LayoutDashboard, Video, DollarSign, User as UserIcon, Settings, LogIn, Clock, CheckCircle2, XCircle, AlertCircle, ExternalLink, Calendar, Briefcase, CheckSquare, Send, MapPin, Activity } from 'lucide-react';
import { signIn, getCreatorApplications, getCreatorPayments, subscribeToUser, getCampaignBriefs, applyToBrief, updateUser, getCreatorBookings, getAllAdTemplates, getCreatorTasks, updateTaskStatus, getCreatorPitches, getUserChats } from '../firebaseService';
import { CreatorApplication, Payment, User, CampaignBrief, Booking, AdTemplate, Task, Pitch, Chat } from '../types';
import { Link } from 'react-router-dom';
import { CAMPAIGN_TEMPLATES } from '../constants';
import { Globe, Clock as ClockIcon, Package, CheckCircle, MessageSquare, ChevronLeft, ChevronRight } from 'lucide-react';
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  eachDayOfInterval, 
  isSameMonth, 
  isSameDay, 
  addMonths, 
  subMonths,
  isToday,
  parseISO,
  isAfter,
  startOfToday,
  formatDistanceToNow
} from 'date-fns';
import MessageButton from '../components/MessageButton';
import CalendarView from '../components/CalendarView';
import PostReviewModal from '../components/PostReviewModal';

export default function CreatorDashboardPage() {
  const [user, setUser] = useState(auth.currentUser);
  const [userData, setUserData] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState<CreatorApplication[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [briefs, setBriefs] = useState<CampaignBrief[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [templates, setTemplates] = useState<AdTemplate[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [pitches, setPitches] = useState<Pitch[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'briefs' | 'applications' | 'payments' | 'profile' | 'calendar' | 'tasks' | 'pitches'>('overview');
  const [taskFilter, setTaskFilter] = useState<Task['status'] | 'all'>('all');
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [selectedPlatform, setSelectedPlatform] = useState<string>('All');
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [isPostReviewModalOpen, setIsPostReviewModalOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({
    displayName: '',
    bio: '',
    city: '',
    category: '',
    phone: '',
    portfolioUrl: '',
    socialHandle: '',
    latitude: undefined as number | undefined,
    longitude: undefined as number | undefined
  });

  useEffect(() => {
    if (userData) {
      setProfileForm({
        displayName: userData.displayName || '',
        bio: userData.bio || '',
        city: userData.city || '',
        category: userData.category || '',
        phone: userData.phone || '',
        portfolioUrl: userData.portfolioUrl || '',
        socialHandle: userData.socialHandle || '',
        latitude: userData.latitude,
        longitude: userData.longitude
      });
    }
  }, [userData]);

  const handleSetLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setProfileForm(prev => ({
            ...prev,
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          }));
        },
        (error) => {
          console.error('Error getting location:', error);
          alert('Failed to get your location. Please ensure location permissions are granted.');
        }
      );
    } else {
      alert('Geolocation is not supported by your browser.');
    }
  };

  const handleGeocode = async () => {
    if (!profileForm.city.trim()) return;
    
    setIsGeocoding(true);
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(profileForm.city)}&limit=1`);
      const data = await response.json();
      
      if (data && data.length > 0) {
        const { lat, lon } = data[0];
        setProfileForm(prev => ({
          ...prev,
          latitude: parseFloat(lat),
          longitude: parseFloat(lon)
        }));
      }
    } catch (error) {
      console.error('Geocoding error:', error);
    } finally {
      setIsGeocoding(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsSavingProfile(true);
    try {
      await updateUser(user.uid, profileForm);
      setIsEditingProfile(false);
    } catch (error) {
      console.error('Failed to update profile:', error);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const platforms = ['All', 'TikTok', 'Instagram', 'YouTube', 'Blog', 'Facebook', 'Other'];

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (!u) setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (user) {
      const unsubUser = subscribeToUser(user.uid, (data) => {
        setUserData(data);
        setLoading(false);
      });
      const unsubApps = getCreatorApplications(user.uid, setApplications);
      const unsubPayments = getCreatorPayments(user.uid, setPayments);
      const unsubBriefs = getCampaignBriefs(setBriefs);
      const unsubBookings = getCreatorBookings(user.uid, setBookings);
      const unsubTemplates = getAllAdTemplates(setTemplates);
      const unsubTasks = getCreatorTasks(user.uid, setTasks);
      const unsubPitches = getCreatorPitches(user.uid, setPitches);
      const unsubChats = getUserChats(user.uid, (data) => {
        setChats(data);
      });
      
      return () => {
        unsubUser();
        unsubApps();
        unsubPayments();
        unsubBriefs();
        unsubBookings();
        unsubTemplates();
        unsubTasks();
        unsubPitches();
        unsubChats();
      };
    }
  }, [user]);

  const recentActivity = useMemo(() => {
    const activities: any[] = [];

    // Add applications
    applications.forEach(app => {
      activities.push({
        id: app.id,
        type: 'application',
        title: 'Application Update',
        description: `Your application to a brief is ${app.status}.`,
        date: (app.createdAt as any)?.toDate?.() || new Date(app.createdAt),
        status: app.status
      });
    });

    // Add tasks
    tasks.forEach(task => {
      activities.push({
        id: task.id,
        type: 'task',
        title: 'Task Assigned',
        description: `New task: ${task.title}`,
        date: (task.createdAt as any)?.toDate?.() || new Date(task.createdAt),
        status: task.status
      });
    });

    // Add pitches
    pitches.forEach(pitch => {
      activities.push({
        id: pitch.id,
        type: 'pitch',
        title: 'Pitch Update',
        description: `Your pitch "${pitch.title}" is ${pitch.status}.`,
        date: (pitch.createdAt as any)?.toDate?.() || new Date(pitch.createdAt),
        status: pitch.status
      });
    });

    // Add messages
    chats.forEach(chat => {
      if (chat.lastMessage) {
        activities.push({
          id: chat.id,
          type: 'message',
          title: 'New Message',
          description: chat.lastMessage,
          date: (chat.lastMessageAt as any)?.toDate?.() || new Date(chat.lastMessageAt as string),
          status: 'unread'
        });
      }
    });

    return activities.sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, 5);
  }, [applications, tasks, pitches, chats]);

  const handleApply = async (briefId: string) => {
    if (!userData || !briefId) return;
    
    setApplyingId(briefId);
    try {
      await applyToBrief(briefId, userData);
      // Success feedback could be added here
    } catch (error) {
      console.error('Failed to apply:', error);
    } finally {
      setApplyingId(null);
    }
  };

  const handleUpdateTaskStatus = async (taskId: string, status: Task['status']) => {
    try {
      await updateTaskStatus(taskId, status);
    } catch (error) {
      console.error('Failed to update task status:', error);
    }
  };

  const hasApplied = (briefId: string) => {
    return applications.some(app => app.briefId === briefId);
  };

  const filteredBriefs = briefs.filter(brief => 
    selectedPlatform === 'All' || brief.platform === selectedPlatform
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-zinc-950 pt-32 px-4">
        <div className="max-w-md mx-auto text-center">
          <div className="w-20 h-20 bg-emerald-500/10 rounded-3xl flex items-center justify-center mx-auto mb-8">
            <LayoutDashboard className="w-10 h-10 text-emerald-500" />
          </div>
          <h1 className="font-display text-4xl uppercase tracking-tighter mb-4">Creator Dashboard</h1>
          <p className="text-zinc-400 mb-8">Please log in to manage your creator profile and track your earnings.</p>
          <button 
            onClick={signIn}
            className="w-full flex items-center justify-center space-x-3 bg-emerald-600 hover:bg-emerald-500 text-white py-4 rounded-2xl font-bold transition-all"
          >
            <LogIn className="w-5 h-5" />
            <span>Login with Google</span>
          </button>
        </div>
      </div>
    );
  }

  if (userData?.role === 'client') {
    return (
      <div className="min-h-screen bg-zinc-950 pt-32 px-4">
        <div className="max-w-md mx-auto text-center">
          <div className="w-20 h-20 bg-amber-500/10 rounded-3xl flex items-center justify-center mx-auto mb-8">
            <AlertCircle className="w-10 h-10 text-amber-500" />
          </div>
          <h1 className="font-display text-4xl uppercase tracking-tighter mb-4">Wrong Dashboard</h1>
          <p className="text-zinc-400 mb-8">You are currently logged in as a Client. Please use the Client Dashboard to manage your campaigns.</p>
          <Link 
            to="/dashboard-redirect"
            className="w-full flex items-center justify-center space-x-3 bg-emerald-600 hover:bg-emerald-500 text-white py-4 rounded-2xl font-bold transition-all"
          >
            <span>Go to Client Dashboard</span>
          </Link>
        </div>
      </div>
    );
  }

  const totalEarnings = payments
    .filter(p => p.status === 'completed')
    .reduce((sum, p) => sum + p.amount, 0);

  const pendingEarnings = payments
    .filter(p => p.status === 'pending')
    .reduce((sum, p) => sum + p.amount, 0);

  const upcomingBookings = bookings
    .filter(b => b.status === 'confirmed' && isAfter(parseISO(b.scheduledDate), startOfToday()))
    .sort((a, b) => parseISO(a.scheduledDate).getTime() - parseISO(b.scheduledDate).getTime());

  return (
    <div className="pt-24 min-h-screen bg-zinc-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-12 gap-6">
          <div>
            <div className="flex items-center space-x-3 mb-2">
              <h1 className="font-display text-5xl uppercase tracking-tighter">Creator Hub</h1>
              <span className="text-[10px] font-bold uppercase tracking-widest px-3 py-1 bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 rounded-full">
                Creator
              </span>
            </div>
            <p className="text-zinc-500">Manage your applications and track your local impact.</p>
          </div>
          <div className="flex flex-wrap gap-4 items-center">
            <button
              onClick={() => setIsPostReviewModalOpen(true)}
              className="flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 rounded-2xl font-bold transition-all shadow-lg shadow-emerald-900/20"
            >
              <Video className="w-5 h-5" />
              <span>Post Video Review</span>
            </button>
            <div className="flex bg-zinc-900 p-1 rounded-2xl border border-zinc-800 overflow-x-auto custom-scrollbar">
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'briefs', label: 'Available Briefs' },
              { id: 'applications', label: 'My Applications' },
              { id: 'payments', label: 'Payments' },
              { id: 'tasks', label: 'Tasks' },
              { id: 'pitches', label: 'My Pitches' },
              { id: 'profile', label: 'Profile' },
              { id: 'calendar', label: 'Calendar' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-6 py-2.5 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${
                  activeTab === tab.id 
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20' 
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait">
          {activeTab === 'overview' && (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-[32px]">
                  <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center text-emerald-500 mb-4">
                    <DollarSign className="w-5 h-5" />
                  </div>
                  <div className="text-4xl font-display text-white mb-1">${totalEarnings.toLocaleString()}</div>
                  <div className="text-sm font-mono text-zinc-500 uppercase tracking-wider">Total Earnings</div>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-[32px]">
                  <div className="w-10 h-10 bg-amber-500/10 rounded-xl flex items-center justify-center text-amber-500 mb-4">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div className="text-4xl font-display text-white mb-1">${pendingEarnings.toLocaleString()}</div>
                  <div className="text-sm font-mono text-zinc-500 uppercase tracking-wider">Pending Payments</div>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-[32px]">
                  <div className="w-10 h-10 bg-blue-500/10 rounded-xl flex items-center justify-center text-blue-500 mb-4">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div className="text-4xl font-display text-white mb-1">{bookings.filter(b => b.status === 'confirmed').length}</div>
                  <div className="text-sm font-mono text-zinc-500 uppercase tracking-wider">Upcoming Work</div>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-[32px]">
                  <div className="w-10 h-10 bg-purple-500/10 rounded-xl flex items-center justify-center text-purple-500 mb-4">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div className="text-4xl font-display text-white mb-1">{applications.length}</div>
                  <div className="text-sm font-mono text-zinc-500 uppercase tracking-wider">Applications</div>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-[32px]">
                  <div className="w-10 h-10 bg-indigo-500/10 rounded-xl flex items-center justify-center text-indigo-500 mb-4">
                    <Send className="w-5 h-5" />
                  </div>
                  <div className="text-4xl font-display text-white mb-1">{pitches.length}</div>
                  <div className="text-sm font-mono text-zinc-500 uppercase tracking-wider">Pitches Sent</div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden">
                  <div className="p-8 border-b border-zinc-800 flex items-center justify-between">
                    <h2 className="text-xl font-bold">Available Briefs</h2>
                    <button onClick={() => setActiveTab('briefs')} className="text-emerald-500 text-sm font-semibold hover:text-emerald-400">View All</button>
                  </div>
                  <div className="p-8 space-y-4">
                    {briefs.length === 0 ? (
                      <p className="text-zinc-500 text-center py-8">No active briefs available.</p>
                    ) : (
                      briefs.slice(0, 3).map((brief) => (
                        <div key={brief.id} className="flex items-center justify-between p-4 bg-zinc-950 rounded-2xl border border-zinc-800">
                          <div>
                            <div className="font-semibold text-white">{brief.title}</div>
                            <div className="flex items-center space-x-2">
                              <span className="text-xs text-zinc-500">Budget: ${brief.budget}</span>
                              {brief.platform && (
                                <span className="text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 bg-zinc-800 text-zinc-400 rounded-full border border-zinc-700">
                                  {brief.platform}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center space-x-3">
                            <div className="text-right mr-4">
                              <div className="text-[10px] font-mono text-zinc-500 uppercase">Deadline</div>
                              <div className="text-xs text-white">{new Date(brief.deadline).toLocaleDateString()}</div>
                            </div>
                            <button 
                              onClick={() => handleApply(brief.id!)}
                              disabled={hasApplied(brief.id!) || applyingId === brief.id}
                              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                                hasApplied(brief.id!) 
                                  ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed' 
                                  : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-900/20'
                              }`}
                            >
                              {applyingId === brief.id ? 'Applying...' : hasApplied(brief.id!) ? 'Applied' : 'Apply'}
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden">
                  <div className="p-8 border-b border-zinc-800 flex items-center justify-between">
                    <h2 className="text-xl font-bold">Recent Payments</h2>
                    <button onClick={() => setActiveTab('payments')} className="text-emerald-500 text-sm font-semibold hover:text-emerald-400">View All</button>
                  </div>
                  <div className="p-8 space-y-4">
                    {payments.length === 0 ? (
                      <p className="text-zinc-500 text-center py-8">No payment history yet.</p>
                    ) : (
                      payments.slice(0, 3).map((payment) => (
                        <div key={payment.id} className="flex items-center justify-between p-4 bg-zinc-950 rounded-2xl border border-zinc-800">
                          <div>
                            <div className="font-semibold text-white">{payment.description}</div>
                            <div className="text-xs text-zinc-500">{new Date(payment.createdAt).toLocaleDateString()}</div>
                          </div>
                          <div className="text-right">
                            <div className="font-bold text-white">${payment.amount}</div>
                            <div className={`text-[10px] font-bold uppercase tracking-wider ${
                              payment.status === 'completed' ? 'text-emerald-500' :
                              payment.status === 'pending' ? 'text-amber-500' :
                              'text-red-500'
                            }`}>
                              {payment.status}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden">
                  <div className="p-8 border-b border-zinc-800 flex items-center justify-between">
                    <h2 className="text-xl font-bold">Recent Activity</h2>
                    <Activity className="w-5 h-5 text-zinc-500" />
                  </div>
                  <div className="p-8 space-y-6">
                    {recentActivity.map((activity, i) => (
                      <div key={i} className="flex items-start space-x-4">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                          activity.type === 'application' ? 'bg-blue-500/10 text-blue-500' :
                          activity.type === 'task' ? 'bg-emerald-500/10 text-emerald-500' :
                          activity.type === 'pitch' ? 'bg-purple-500/10 text-purple-500' :
                          'bg-amber-500/10 text-amber-500'
                        }`}>
                          {activity.type === 'application' && <Briefcase className="w-5 h-5" />}
                          {activity.type === 'task' && <CheckSquare className="w-5 h-5" />}
                          {activity.type === 'pitch' && <Send className="w-5 h-5" />}
                          {activity.type === 'message' && <MessageSquare className="w-5 h-5" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-white font-semibold truncate">{activity.title}</p>
                          <p className="text-xs text-zinc-400 mt-0.5 line-clamp-1">{activity.description}</p>
                          <p className="text-[10px] text-zinc-500 mt-1 font-mono uppercase tracking-wider">
                            {formatDistanceToNow(activity.date, { addSuffix: true })}
                          </p>
                        </div>
                      </div>
                    ))}
                    {recentActivity.length === 0 && (
                      <div className="text-center py-8">
                        <Activity className="w-12 h-12 text-zinc-800 mx-auto mb-3" />
                        <p className="text-sm text-zinc-500 italic">No recent activity to show.</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden">
                  <div className="p-8 border-b border-zinc-800 flex items-center justify-between">
                    <h2 className="text-xl font-bold">Upcoming Bookings</h2>
                    <button onClick={() => setActiveTab('calendar')} className="text-emerald-500 text-sm font-semibold hover:text-emerald-400">View Calendar</button>
                  </div>
                  <div className="p-8 space-y-4">
                    {upcomingBookings.length === 0 ? (
                      <p className="text-zinc-500 text-center py-8">No upcoming bookings scheduled.</p>
                    ) : (
                      upcomingBookings.slice(0, 3).map((booking) => {
                        const template = templates.find(t => t.id === booking.templateId);
                        return (
                          <div key={booking.id} className="flex items-center justify-between p-4 bg-zinc-950 rounded-2xl border border-zinc-800">
                            <div className="flex items-center space-x-4">
                              <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center text-emerald-500">
                                <Calendar className="w-5 h-5" />
                              </div>
                              <div>
                                <div className="font-semibold text-white">{template?.name || 'Booking'}</div>
                                <div className="text-xs text-zinc-500">{format(parseISO(booking.scheduledDate), 'MMM d, yyyy • HH:mm')}</div>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="font-bold text-white">${booking.amount}</div>
                              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-500">Confirmed</div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'tasks' && (
            <motion.div
              key="tasks"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <div className="bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden">
                <div className="p-8 border-b border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-bold">Your Tasks</h2>
                    <div className="flex items-center space-x-2 text-sm text-zinc-500 mt-1">
                      <CheckSquare className="w-4 h-4" />
                      <span>{tasks.length} Total Tasks</span>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 bg-zinc-950 p-1 rounded-xl border border-zinc-800">
                    {['all', 'pending', 'in-progress', 'review', 'completed', 'cancelled'].map((status) => (
                      <button
                        key={status}
                        onClick={() => setTaskFilter(status as any)}
                        className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest transition-all ${
                          taskFilter === status
                            ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20'
                            : 'text-zinc-500 hover:text-zinc-300'
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="p-8">
                  {tasks.filter(t => taskFilter === 'all' || t.status === taskFilter).length === 0 ? (
                    <div className="text-center py-20">
                      <CheckSquare className="w-16 h-16 text-zinc-800 mx-auto mb-6" />
                      <h3 className="text-xl font-bold text-white mb-2">No tasks found</h3>
                      <p className="text-zinc-500">
                        {taskFilter === 'all' 
                          ? "When clients assign you tasks, they will appear here."
                          : `You don't have any tasks with status "${taskFilter}".`}
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-6">
                      {tasks
                        .filter(t => taskFilter === 'all' || t.status === taskFilter)
                        .map((task) => (
                        <div key={task.id} className="p-8 bg-zinc-950 rounded-[32px] border border-zinc-800 group">
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                            <div className="flex-grow">
                              <div className="flex items-center space-x-3 mb-4">
                                <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${
                                  task.status === 'completed' ? 'bg-emerald-500/10 text-emerald-500' :
                                  task.status === 'in-progress' ? 'bg-blue-500/10 text-blue-500' :
                                  task.status === 'review' ? 'bg-amber-500/10 text-amber-500' :
                                  task.status === 'cancelled' ? 'bg-red-500/10 text-red-500' :
                                  'bg-zinc-500/10 text-zinc-500'
                                }`}>
                                  {task.status}
                                </span>
                                <span className="text-zinc-600 text-xs font-mono">ID: {task.id?.slice(0, 8)}</span>
                              </div>
                              <h3 className="text-2xl font-bold text-white mb-3">{task.title}</h3>
                              <p className="text-zinc-400 mb-6 leading-relaxed max-w-3xl">{task.description}</p>
                              
                              <div className="flex flex-wrap gap-8">
                                <div className="space-y-1">
                                  <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Budget</div>
                                  <div className="text-xl font-bold text-white">${task.budget}</div>
                                </div>
                                <div className="space-y-1">
                                  <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Deadline</div>
                                  <div className="text-xl font-bold text-white">{new Date(task.deadline).toLocaleDateString()}</div>
                                </div>
                              </div>
                            </div>
                            <div className="flex flex-col space-y-3 lg:w-48">
                              {task.status === 'pending' && (
                                <button 
                                  onClick={() => handleUpdateTaskStatus(task.id!, 'in-progress')}
                                  className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-4 rounded-2xl font-bold transition-all shadow-lg shadow-emerald-900/20"
                                >
                                  Accept Task
                                </button>
                              )}
                              {task.status === 'in-progress' && (
                                <button 
                                  onClick={() => handleUpdateTaskStatus(task.id!, 'review')}
                                  className="w-full bg-blue-600 hover:bg-blue-500 text-white py-4 rounded-2xl font-bold transition-all shadow-lg shadow-blue-900/20"
                                >
                                  Submit for Review
                                </button>
                              )}
                              {task.status === 'review' && (
                                <div className="w-full bg-zinc-800 text-zinc-500 py-4 rounded-2xl font-bold text-center">
                                  Under Review
                                </div>
                              )}
                              <MessageButton 
                                recipientId={task.clientId} 
                                currentUserId={user.uid}
                                className="w-full bg-zinc-900 hover:bg-zinc-800 text-zinc-400 py-4 rounded-2xl font-bold transition-all border border-zinc-800 flex items-center justify-center space-x-2"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'pitches' && (
            <motion.div
              key="pitches"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <div className="bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden">
                <div className="p-8 border-b border-zinc-800 flex items-center justify-between">
                  <h2 className="text-2xl font-bold">Your Pitches</h2>
                  <Link 
                    to="/business-marketplace"
                    className="flex items-center space-x-2 text-sm text-emerald-500 hover:text-emerald-400 font-bold"
                  >
                    <Send className="w-4 h-4" />
                    <span>Find Businesses to Pitch</span>
                  </Link>
                </div>
                <div className="p-8">
                  {pitches.length === 0 ? (
                    <div className="text-center py-20">
                      <Send className="w-16 h-16 text-zinc-800 mx-auto mb-6" />
                      <h3 className="text-xl font-bold text-white mb-2">No pitches sent yet</h3>
                      <p className="text-zinc-500 mb-8">Start pitching your services to businesses in the marketplace.</p>
                      <Link to="/business-marketplace" className="bg-emerald-600 hover:bg-emerald-500 text-white px-8 py-3 rounded-xl font-bold transition-all">
                        Browse Businesses
                      </Link>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-6">
                      {pitches.map((pitch) => (
                        <div key={pitch.id} className="p-8 bg-zinc-950 rounded-[32px] border border-zinc-800 group">
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                            <div className="flex-grow">
                              <div className="flex items-center space-x-3 mb-4">
                                <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${
                                  pitch.status === 'accepted' ? 'bg-emerald-500/10 text-emerald-500' :
                                  pitch.status === 'pending' ? 'bg-amber-500/10 text-amber-500' :
                                  pitch.status === 'rejected' ? 'bg-red-500/10 text-red-500' :
                                  'bg-blue-500/10 text-blue-500'
                                }`}>
                                  {pitch.status}
                                </span>
                                <span className="text-zinc-600 text-xs font-mono">ID: {pitch.id?.slice(0, 8)}</span>
                              </div>
                              <h3 className="text-2xl font-bold text-white mb-3">{pitch.title}</h3>
                              <p className="text-zinc-400 mb-6 leading-relaxed max-w-3xl">{pitch.description}</p>
                              
                              <div className="flex flex-wrap gap-8">
                                <div className="space-y-1">
                                  <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Proposed Budget</div>
                                  <div className="text-xl font-bold text-white">${pitch.budget}</div>
                                </div>
                                <div className="space-y-1">
                                  <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Sent On</div>
                                  <div className="text-xl font-bold text-white">{new Date(pitch.createdAt).toLocaleDateString()}</div>
                                </div>
                              </div>
                            </div>
                            <div className="flex flex-col space-y-3 lg:w-48">
                              <MessageButton 
                                recipientId={pitch.clientId} 
                                currentUserId={user.uid}
                                className="w-full bg-zinc-900 hover:bg-zinc-800 text-zinc-400 py-4 rounded-2xl font-bold transition-all border border-zinc-800 flex items-center justify-center space-x-2"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'briefs' && (
            <motion.div
              key="briefs"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden"
            >
              <div className="p-8 border-b border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <h2 className="text-2xl font-bold">Available Campaign Briefs</h2>
                <div className="flex items-center space-x-2 bg-zinc-950 p-1 rounded-xl border border-zinc-800 overflow-x-auto custom-scrollbar">
                  {platforms.map((platform) => (
                    <button
                      key={platform}
                      onClick={() => setSelectedPlatform(platform)}
                      className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                        selectedPlatform === platform
                          ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20'
                          : 'text-zinc-500 hover:text-white'
                      }`}
                    >
                      {platform}
                    </button>
                  ))}
                </div>
              </div>
              <div className="p-8">
                {filteredBriefs.length === 0 ? (
                  <div className="text-center py-20">
                    <Briefcase className="w-16 h-16 text-zinc-800 mx-auto mb-6" />
                    <h3 className="text-xl font-bold text-white mb-2">No briefs found</h3>
                    <p className="text-zinc-500">Try adjusting your platform filter or check back later.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-6">
                    {filteredBriefs.map((brief) => (
                      <div key={brief.id} className="p-8 bg-zinc-950 rounded-[32px] border border-zinc-800 hover:border-emerald-500/30 transition-all group">
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                          <div className="flex-grow">
                            <div className="flex items-center space-x-3 mb-4">
                              <span className="px-3 py-1 bg-emerald-500/10 text-emerald-500 rounded-full text-[10px] font-bold uppercase tracking-widest">Active Brief</span>
                              {brief.type && (
                                <span className="px-3 py-1 bg-zinc-800 text-zinc-400 rounded-full text-[10px] font-bold uppercase tracking-widest">{brief.type.replace('-', ' ')}</span>
                              )}
                              <span className="text-zinc-600 text-xs font-mono">ID: {brief.id?.slice(0, 8)}</span>
                            </div>
                            <h3 className="text-2xl font-bold text-white mb-3 group-hover:text-emerald-500 transition-colors">{brief.title}</h3>
                            <p className="text-zinc-400 mb-6 leading-relaxed max-w-3xl">{brief.description}</p>
                            
                            {/* Template Details for Creators */}
                            {CAMPAIGN_TEMPLATES.find(t => t.id === brief.type) && (
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8 bg-zinc-900/50 p-4 rounded-2xl border border-zinc-800">
                                <div className="flex items-center space-x-2">
                                  <Globe className="w-3 h-3 text-emerald-500" />
                                  <div className="text-[10px] uppercase tracking-widest text-zinc-500">
                                    <div className="font-bold text-zinc-300">{CAMPAIGN_TEMPLATES.find(t => t.id === brief.type)?.platform}</div>
                                    Platform
                                  </div>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <ClockIcon className="w-3 h-3 text-emerald-500" />
                                  <div className="text-[10px] uppercase tracking-widest text-zinc-500">
                                    <div className="font-bold text-zinc-300">{CAMPAIGN_TEMPLATES.find(t => t.id === brief.type)?.estimatedTurnaround}</div>
                                    Turnaround
                                  </div>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <Package className="w-3 h-3 text-emerald-500" />
                                  <div className="text-[10px] uppercase tracking-widest text-zinc-500">
                                    <div className="font-bold text-zinc-300">{CAMPAIGN_TEMPLATES.find(t => t.id === brief.type)?.deliverables.length} Items</div>
                                    Deliverables
                                  </div>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <CheckCircle className="w-3 h-3 text-emerald-500" />
                                  <div className="text-[10px] uppercase tracking-widest text-zinc-500">
                                    <div className="font-bold text-zinc-300">{CAMPAIGN_TEMPLATES.find(t => t.id === brief.type)?.category}</div>
                                    Goal
                                  </div>
                                </div>
                              </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                              <div className="space-y-2">
                                <h4 className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Requirements</h4>
                                <p className="text-sm text-zinc-300">{brief.requirements}</p>
                              </div>
                              <div className="flex flex-wrap gap-8">
                                <div className="space-y-1">
                                  <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Budget</div>
                                  <div className="text-xl font-bold text-white">${brief.budget}</div>
                                </div>
                                <div className="space-y-1">
                                  <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Deadline</div>
                                  <div className="text-xl font-bold text-white">{new Date(brief.deadline).toLocaleDateString()}</div>
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-col space-y-3 lg:w-48">
                            <button 
                              onClick={() => handleApply(brief.id!)}
                              disabled={hasApplied(brief.id!) || applyingId === brief.id}
                              className={`w-full py-4 rounded-2xl font-bold transition-all shadow-lg ${
                                hasApplied(brief.id!) 
                                  ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed shadow-none' 
                                  : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-900/20'
                              }`}
                            >
                              {applyingId === brief.id ? 'Applying...' : hasApplied(brief.id!) ? 'Applied' : 'Apply Now'}
                            </button>
                            <MessageButton 
                              recipientId={brief.clientId} 
                              currentUserId={user.uid}
                              briefId={brief.id}
                              className="w-full bg-zinc-900 hover:bg-zinc-800 text-zinc-400 py-4 rounded-2xl font-bold transition-all border border-zinc-800 flex items-center justify-center space-x-2"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'applications' && (
            <motion.div
              key="applications"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden"
            >
              <div className="p-8 border-b border-zinc-800">
                <h2 className="text-2xl font-bold">Your Applications</h2>
              </div>
              <div className="p-8">
                {applications.length === 0 ? (
                  <div className="text-center py-20">
                    <Video className="w-16 h-16 text-zinc-800 mx-auto mb-6" />
                    <h3 className="text-xl font-bold text-white mb-2">No applications found</h3>
                    <p className="text-zinc-500 mb-8">You haven't submitted any creator applications yet.</p>
                    <a href="/apply" className="bg-emerald-600 hover:bg-emerald-500 text-white px-8 py-3 rounded-xl font-bold transition-all">
                      Apply Now
                    </a>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    {applications.map((app) => (
                      <div key={app.id} className="p-6 bg-zinc-950 rounded-3xl border border-zinc-800 hover:border-emerald-500/30 transition-all group">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                          <div className="flex items-start space-x-4">
                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                              app.status === 'pending' ? 'bg-amber-500/10 text-amber-500' :
                              app.status === 'accepted' ? 'bg-emerald-500/10 text-emerald-500' :
                              'bg-red-500/10 text-red-500'
                            }`}>
                              {app.status === 'pending' ? <Clock className="w-6 h-6" /> :
                               app.status === 'accepted' ? <CheckCircle2 className="w-6 h-6" /> :
                               <XCircle className="w-6 h-6" />}
                            </div>
                            <div>
                              <h3 className="text-xl font-bold text-white mb-1">
                                {app.briefId 
                                  ? briefs.find(b => b.id === app.briefId)?.title || 'Campaign Application'
                                  : `${app.city} Application`}
                              </h3>
                              <p className="text-zinc-500 text-sm mb-2">Submitted on {new Date(app.createdAt).toLocaleDateString()}</p>
                              <div className="flex flex-wrap gap-2">
                                <span className="px-2 py-1 bg-zinc-900 rounded text-[10px] font-mono text-zinc-400 uppercase tracking-wider">{app.socialHandle}</span>
                                <a href={app.portfolioUrl} target="_blank" rel="noopener noreferrer" className="px-2 py-1 bg-zinc-900 rounded text-[10px] font-mono text-emerald-500 uppercase tracking-wider flex items-center space-x-1 hover:bg-zinc-800">
                                  <span>Portfolio</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-col items-end">
                            <div className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-2 ${
                              app.status === 'pending' ? 'bg-amber-500/10 text-amber-500' :
                              app.status === 'accepted' ? 'bg-emerald-500/10 text-emerald-500' :
                              'bg-red-500/10 text-red-500'
                            }`}>
                              {app.status}
                            </div>
                            <p className="text-xs text-zinc-600">ID: {app.id?.slice(0, 8)}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'payments' && (
            <motion.div
              key="payments"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden"
            >
              <div className="p-8 border-b border-zinc-800 flex items-center justify-between">
                <h2 className="text-2xl font-bold">Payment History</h2>
                <div className="text-right">
                  <div className="text-sm text-zinc-500 uppercase font-mono tracking-wider">Available Balance</div>
                  <div className="text-3xl font-display text-emerald-500">${totalEarnings.toLocaleString()}</div>
                </div>
              </div>
              <div className="p-8">
                {payments.length === 0 ? (
                  <div className="text-center py-20">
                    <DollarSign className="w-16 h-16 text-zinc-800 mx-auto mb-6" />
                    <h3 className="text-xl font-bold text-white mb-2">No payments yet</h3>
                    <p className="text-zinc-500">Earnings from your approved content will appear here.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 border-b border-zinc-800">
                          <th className="pb-4 font-normal">Date</th>
                          <th className="pb-4 font-normal">Description</th>
                          <th className="pb-4 font-normal">Status</th>
                          <th className="pb-4 font-normal text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800">
                        {payments.map((payment) => (
                          <tr key={payment.id} className="group">
                            <td className="py-6 text-sm text-zinc-400">{new Date(payment.createdAt).toLocaleDateString()}</td>
                            <td className="py-6">
                              <div className="font-semibold text-white">{payment.description}</div>
                              <div className="text-xs text-zinc-500">ID: {payment.id?.slice(0, 8)}</div>
                            </td>
                            <td className="py-6">
                              <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                payment.status === 'completed' ? 'bg-emerald-500/10 text-emerald-500' :
                                payment.status === 'pending' ? 'bg-amber-500/10 text-amber-500' :
                                'bg-red-500/10 text-red-500'
                              }`}>
                                {payment.status}
                              </span>
                            </td>
                            <td className="py-6 text-right">
                              <div className="font-bold text-white text-lg">${payment.amount}</div>
                              <div className="text-[10px] text-zinc-500 uppercase">{payment.currency}</div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'calendar' && (
            <motion.div
              key="calendar"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <CalendarView bookings={bookings} templates={templates} tasks={tasks} currentUserId={user.uid} />
            </motion.div>
          )}

          {activeTab === 'profile' && (
            <motion.div
              key="profile"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-2xl mx-auto"
            >
              <div className="bg-zinc-900 border border-zinc-800 rounded-[32px] p-8 sm:p-12">
                {!isEditingProfile ? (
                  <>
                    <div className="flex items-center space-x-6 mb-12">
                      <div className="relative group">
                        {user.photoURL ? (
                          <img src={user.photoURL} alt={user.displayName || ''} className="w-24 h-24 rounded-3xl object-cover border-2 border-zinc-800 group-hover:border-emerald-500/50 transition-all" referrerPolicy="no-referrer" />
                        ) : (
                          <div className="w-24 h-24 bg-zinc-800 rounded-3xl flex items-center justify-center border-2 border-zinc-800 group-hover:border-emerald-500/50 transition-all">
                            <UserIcon className="w-10 h-10 text-zinc-600" />
                          </div>
                        )}
                        <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-emerald-600 rounded-xl flex items-center justify-center border-4 border-zinc-900">
                          <Settings className="w-4 h-4 text-white" />
                        </div>
                      </div>
                      <div>
                        <h2 className="text-3xl font-bold text-white mb-1">{userData?.displayName}</h2>
                        <p className="text-zinc-500">{user.email}</p>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div className="space-y-1">
                          <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Category</label>
                          <p className="text-white font-medium">{userData?.category || 'Not set'}</p>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Location</label>
                          <p className="text-white font-medium">{userData?.city || 'Not set'}</p>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Phone</label>
                          <p className="text-white font-medium">{userData?.phone || 'Not set'}</p>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Social Handle</label>
                          <p className="text-white font-medium">{userData?.socialHandle || 'Not set'}</p>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Bio</label>
                        <p className="text-zinc-400 text-sm leading-relaxed">{userData?.bio || 'No bio provided yet.'}</p>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Portfolio</label>
                        {userData?.portfolioUrl ? (
                          <a href={userData.portfolioUrl} target="_blank" rel="noopener noreferrer" className="text-emerald-500 hover:underline flex items-center space-x-2">
                            <span>View Portfolio</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <p className="text-zinc-600 italic text-sm">No portfolio link added.</p>
                        )}
                      </div>

                      <div className="pt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <button 
                          onClick={() => setIsEditingProfile(true)}
                          className="flex items-center justify-center space-x-2 bg-emerald-600 hover:bg-emerald-500 text-white py-4 rounded-xl font-semibold transition-all"
                        >
                          <UserIcon className="w-4 h-4" />
                          <span>Edit Profile</span>
                        </button>
                        <button className="flex items-center justify-center space-x-2 bg-zinc-800 hover:bg-zinc-700 text-white py-4 rounded-xl font-semibold transition-all">
                          <Settings className="w-4 h-4" />
                          <span>Account Settings</span>
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <form onSubmit={handleSaveProfile} className="space-y-6">
                    <div className="flex items-center justify-between mb-8">
                      <h2 className="text-2xl font-bold text-white">Edit Profile</h2>
                      <button 
                        type="button"
                        onClick={() => setIsEditingProfile(false)}
                        className="text-zinc-500 hover:text-white"
                      >
                        Cancel
                      </button>
                    </div>

                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">Display Name</label>
                        <input
                          type="text"
                          value={profileForm.displayName}
                          onChange={(e) => setProfileForm({ ...profileForm, displayName: e.target.value })}
                          className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500 outline-none transition-all"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">Category</label>
                          <input
                            type="text"
                            value={profileForm.category}
                            onChange={(e) => setProfileForm({ ...profileForm, category: e.target.value })}
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500 outline-none transition-all"
                            placeholder="e.g. Lifestyle, Tech"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">City</label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={profileForm.city}
                              onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                              className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500 outline-none transition-all"
                              placeholder="e.g. Los Angeles, CA"
                            />
                            <button
                              type="button"
                              onClick={handleGeocode}
                              disabled={isGeocoding || !profileForm.city.trim()}
                              className="px-4 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2"
                              title="Update coordinates from city"
                            >
                              {isGeocoding ? (
                                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                              ) : (
                                <Globe className="w-4 h-4" />
                              )}
                              <span className="hidden sm:inline">Locate</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">Phone</label>
                          <input
                            type="tel"
                            value={profileForm.phone}
                            onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500 outline-none transition-all"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">Social Handle</label>
                          <input
                            type="text"
                            value={profileForm.socialHandle}
                            onChange={(e) => setProfileForm({ ...profileForm, socialHandle: e.target.value })}
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500 outline-none transition-all"
                            placeholder="@username"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">Location Coordinates</label>
                        <div className="flex items-center gap-3">
                          <div className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-zinc-400 text-sm">
                            {profileForm.latitude && profileForm.longitude 
                              ? `${profileForm.latitude.toFixed(4)}, ${profileForm.longitude.toFixed(4)}`
                              : 'Coordinates not set'}
                          </div>
                          <button
                            type="button"
                            onClick={handleSetLocation}
                            className="px-4 py-3 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2"
                          >
                            <MapPin className="w-4 h-4" />
                            <span>Set Current</span>
                          </button>
                        </div>
                        <p className="text-[10px] text-zinc-500">Setting your location enables distance-based filtering in the marketplace.</p>
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">Portfolio URL</label>
                        <input
                          type="url"
                          value={profileForm.portfolioUrl}
                          onChange={(e) => setProfileForm({ ...profileForm, portfolioUrl: e.target.value })}
                          className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500 outline-none transition-all"
                          placeholder="https://..."
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">Bio</label>
                        <textarea
                          rows={4}
                          value={profileForm.bio}
                          onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                          className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500 outline-none transition-all resize-none"
                        />
                      </div>
                    </div>

                    <button
                      disabled={isSavingProfile}
                      type="submit"
                      className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-800 text-white py-4 rounded-2xl font-bold transition-all shadow-lg shadow-emerald-900/20"
                    >
                      {isSavingProfile ? 'Saving Changes...' : 'Save Profile'}
                    </button>
                  </form>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <PostReviewModal 
        isOpen={isPostReviewModalOpen}
        onClose={() => setIsPostReviewModalOpen(false)}
        creatorId={user.uid}
      />
    </div>
  );
}
