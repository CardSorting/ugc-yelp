import { useState, useEffect, useMemo } from 'react';
import { auth, db } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { motion, AnimatePresence } from 'motion/react';
import { LayoutDashboard, Video, BarChart3, Settings, LogIn, AlertCircle, Plus, X, Calendar, DollarSign, FileText, User as UserIcon, ExternalLink, Heart, Star, MapPin, CheckSquare, Clock, ChevronRight, Send, Sparkles, MessageSquare, Globe, Package, Users, CheckCircle, Activity } from 'lucide-react';
import { signIn, subscribeToUser, createCampaignBrief, getClientCampaignBriefs, getBriefApplications, updateUser, getUserFavorites, getCreators, toggleFavorite, createTask, getClientTasks, updateTaskStatus, getClientPitches, updatePitchStatus, getUserChats } from '../firebaseService';
import { User, CampaignBrief, CreatorApplication, Favorite, Task, Pitch, Chat } from '../types';
import { Link } from 'react-router-dom';
import { CAMPAIGN_TEMPLATES, CampaignTemplate } from '../constants';
import { GoogleGenAI } from "@google/genai";
import { formatDistanceToNow } from 'date-fns';
import MessageButton from '../components/MessageButton';

export default function DashboardPage() {
  const [user, setUser] = useState(auth.currentUser);
  const [userData, setUserData] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [briefs, setBriefs] = useState<CampaignBrief[]>([]);
  const [briefApplications, setBriefApplications] = useState<Record<string, CreatorApplication[]>>({});
  const [expandedBrief, setExpandedBrief] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'profile' | 'favorites' | 'tasks' | 'pitches'>('overview');
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [creators, setCreators] = useState<User[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [pitches, setPitches] = useState<Pitch[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isSubmittingTask, setIsSubmittingTask] = useState(false);
  const [taskFormData, setTaskFormData] = useState({
    creatorId: '',
    title: '',
    description: '',
    deadline: '',
    budget: '',
    campaignBriefId: ''
  });
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [profileForm, setProfileForm] = useState({
    displayName: '',
    bio: '',
    city: '',
    phone: '',
    latitude: undefined as number | undefined,
    longitude: undefined as number | undefined
  });

  useEffect(() => {
    if (userData) {
      setProfileForm({
        displayName: userData.displayName || '',
        bio: userData.bio || '',
        city: userData.city || '',
        phone: userData.phone || '',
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

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    requirements: '',
    budget: '',
    deadline: '',
    type: CAMPAIGN_TEMPLATES[0].id
  });

  const handleTemplateSelect = (template: CampaignTemplate) => {
    setFormData({
      ...formData,
      title: template.name,
      description: template.description,
      requirements: template.requirements,
      budget: template.defaultBudget.toString(),
      type: template.id
    });
  };

  const optimizeBrief = async () => {
    if (!formData.title || !formData.description) return;
    
    setIsOptimizing(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const template = CAMPAIGN_TEMPLATES.find(t => t.id === formData.type);
      
      const prompt = `
        As a marketing expert, optimize this campaign brief for a local business.
        Template Type: ${template?.name}
        Current Title: ${formData.title}
        Current Description: ${formData.description}
        Current Requirements: ${formData.requirements}
        
        Please provide a more professional and compelling version of the description and requirements.
        Return the result in JSON format with "description" and "requirements" fields.
        Keep it concise but impactful for local creators.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
          responseMimeType: "application/json"
        }
      });

      const result = JSON.parse(response.text || '{}');
      if (result.description && result.requirements) {
        setFormData({
          ...formData,
          description: result.description,
          requirements: result.requirements
        });
      }
    } catch (error) {
      console.error('Optimization failed:', error);
    } finally {
      setIsOptimizing(false);
    }
  };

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
      
      const unsubBriefs = getClientCampaignBriefs(user.uid, (data) => {
        setBriefs(data);
        // Subscribe to applications for each brief
        data.forEach(brief => {
          if (brief.id) {
            getBriefApplications(brief.id, (apps) => {
              setBriefApplications(prev => ({ ...prev, [brief.id!]: apps }));
            });
          }
        });
      });

      const unsubFavorites = getUserFavorites(user.uid, (data) => {
        setFavorites(data);
      });

      const unsubCreators = getCreators((data) => {
        setCreators(data);
      });

      const unsubTasks = getClientTasks(user.uid, (data) => {
        setTasks(data);
      });

      const unsubPitches = getClientPitches(user.uid, (data) => {
        setPitches(data);
      });

      const unsubChats = getUserChats(user.uid, (data) => {
        setChats(data);
      });
      
      return () => {
        unsubscribe();
        unsubBriefs();
        unsubFavorites();
        unsubCreators();
        unsubTasks();
        unsubPitches();
        unsubChats();
      };
    }
  }, [user]);

  const recentActivity = useMemo(() => {
    const activities: any[] = [];

    // Add brief applications
    Object.values(briefApplications).flat().forEach(app => {
      activities.push({
        id: app.id,
        type: 'application',
        title: 'New Application',
        description: `${app.name} applied to your brief.`,
        date: app.createdAt?.toDate?.() || new Date(app.createdAt),
        status: app.status
      });
    });

    // Add tasks
    tasks.forEach(task => {
      activities.push({
        id: task.id,
        type: 'task',
        title: 'Task Update',
        description: `Task "${task.title}" is now ${task.status}.`,
        date: task.createdAt?.toDate?.() || new Date(task.createdAt),
        status: task.status
      });
    });

    // Add pitches
    pitches.forEach(pitch => {
      activities.push({
        id: pitch.id,
        type: 'pitch',
        title: 'New Pitch',
        description: `You received a new pitch: ${pitch.title}`,
        date: pitch.createdAt?.toDate?.() || new Date(pitch.createdAt),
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
  }, [briefApplications, tasks, pitches, chats]);

  const handleCreateBrief = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsSubmitting(true);
    try {
      const selectedTemplate = CAMPAIGN_TEMPLATES.find(t => t.id === formData.type);
      
      await createCampaignBrief({
        clientId: user.uid,
        title: formData.title,
        description: formData.description,
        requirements: formData.requirements,
        budget: Number(formData.budget),
        deadline: new Date(formData.deadline).toISOString(),
        type: formData.type,
        platform: selectedTemplate?.platform
      });
      setIsModalOpen(false);
      setFormData({ title: '', description: '', requirements: '', budget: '', deadline: '', type: CAMPAIGN_TEMPLATES[0].id });
    } catch (error) {
      console.error('Failed to create brief:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleFavorite = async (creatorId: string) => {
    if (!user) return;
    try {
      await toggleFavorite(user.uid, creatorId);
    } catch (error) {
      console.error('Failed to toggle favorite:', error);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsSubmittingTask(true);
    try {
      await createTask({
        clientId: user.uid,
        creatorId: taskFormData.creatorId,
        title: taskFormData.title,
        description: taskFormData.description,
        deadline: new Date(taskFormData.deadline).toISOString(),
        budget: Number(taskFormData.budget),
        campaignBriefId: taskFormData.campaignBriefId || undefined
      });
      setIsTaskModalOpen(false);
      setTaskFormData({ creatorId: '', title: '', description: '', deadline: '', budget: '', campaignBriefId: '' });
    } catch (error) {
      console.error('Failed to create task:', error);
    } finally {
      setIsSubmittingTask(false);
    }
  };

  const handleUpdateTaskStatus = async (taskId: string, status: Task['status']) => {
    try {
      await updateTaskStatus(taskId, status);
    } catch (error) {
      console.error('Failed to update task status:', error);
    }
  };

  const favoritedCreators = creators.filter(c => favorites.some(f => f.creatorId === c.uid));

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
          <h1 className="font-display text-4xl uppercase tracking-tighter mb-4">Client Dashboard</h1>
          <p className="text-zinc-400 mb-8">Please log in to view your active campaigns and performance data.</p>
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

  if (userData?.role === 'creator') {
    return (
      <div className="min-h-screen bg-zinc-950 pt-32 px-4">
        <div className="max-w-md mx-auto text-center">
          <div className="w-20 h-20 bg-amber-500/10 rounded-3xl flex items-center justify-center mx-auto mb-8">
            <AlertCircle className="w-10 h-10 text-amber-500" />
          </div>
          <h1 className="font-display text-4xl uppercase tracking-tighter mb-4">Wrong Dashboard</h1>
          <p className="text-zinc-400 mb-8">You are currently logged in as a Creator. Please use the Creator Hub to manage your profile.</p>
          <Link 
            to="/dashboard-redirect"
            className="w-full flex items-center justify-center space-x-3 bg-emerald-600 hover:bg-emerald-500 text-white py-4 rounded-2xl font-bold transition-all"
          >
            <span>Go to Creator Hub</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-24 min-h-screen bg-zinc-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-12 gap-6">
          <div>
            <div className="flex items-center space-x-3 mb-2">
              <h1 className="font-display text-5xl uppercase tracking-tighter">Welcome, {user.displayName?.split(' ')[0]}</h1>
              <span className="text-[10px] font-bold uppercase tracking-widest px-3 py-1 bg-blue-500/10 text-blue-500 border border-blue-500/20 rounded-full">
                Client
              </span>
            </div>
            <p className="text-zinc-500">Here's what's happening with your local campaigns.</p>
          </div>
          <div className="flex flex-col md:flex-row items-center gap-4">
            <div className="flex bg-zinc-900 p-1 rounded-2xl border border-zinc-800">
              <button
                onClick={() => setActiveTab('overview')}
                className={`px-6 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  activeTab === 'overview' 
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20' 
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Overview
              </button>
              <button
                onClick={() => setActiveTab('profile')}
                className={`px-6 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  activeTab === 'profile' 
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20' 
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Profile
              </button>
              <button
                onClick={() => setActiveTab('favorites')}
                className={`px-6 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  activeTab === 'favorites' 
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20' 
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Favorites
              </button>
              <button
                onClick={() => setActiveTab('tasks')}
                className={`px-6 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  activeTab === 'tasks' 
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20' 
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Tasks
              </button>
              <button
                onClick={() => setActiveTab('pitches')}
                className={`px-6 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  activeTab === 'pitches' 
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20' 
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Pitches
              </button>
            </div>
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setIsTaskModalOpen(true)}
                className="flex items-center space-x-2 bg-zinc-900 hover:bg-zinc-800 text-white px-6 py-3 rounded-xl font-semibold transition-all border border-zinc-800"
              >
                <CheckSquare className="w-5 h-5" />
                <span>Assign Task</span>
              </button>
              <button 
                onClick={() => setIsModalOpen(true)}
                className="flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 rounded-xl font-semibold transition-all shadow-lg shadow-emerald-900/20"
              >
                <Plus className="w-5 h-5" />
                <span>New Campaign Brief</span>
              </button>
            </div>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'overview' ? (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
                {[
                  { 
                    label: 'Total Spend', 
                    value: `$${briefs.reduce((acc, b) => acc + (Number(b.budget) || 0), 0).toLocaleString()}`, 
                    icon: <DollarSign className="w-5 h-5" /> 
                  },
                  { 
                    label: 'Active Campaigns', 
                    value: briefs.filter(b => b.status === 'active').length.toString(), 
                    icon: <Video className="w-5 h-5" /> 
                  },
                  { 
                    label: 'Total Views', 
                    value: '12.4K', 
                    icon: <BarChart3 className="w-5 h-5" /> 
                  },
                  { 
                    label: 'Avg. Engagement', 
                    value: '4.8%', 
                    icon: <Settings className="w-5 h-5" /> 
                  },
                  { 
                    label: 'Pitches Received', 
                    value: pitches.length.toString(), 
                    icon: <Send className="w-5 h-5" /> 
                  }
                ].map((stat, i) => (
                  <div key={i} className="bg-zinc-900 border border-zinc-800 p-8 rounded-[32px]">
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center text-emerald-500">
                        {stat.icon}
                      </div>
                    </div>
                    <div className="text-4xl font-display text-white mb-1">{stat.value}</div>
                    <div className="text-sm font-mono text-zinc-500 uppercase tracking-wider">{stat.label}</div>
                  </div>
                ))}
              </div>

              {/* Performance Highlights */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-12">
                <div className="bg-zinc-900 border border-zinc-800 rounded-[32px] p-8">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xl font-bold">Performance Highlights</h3>
                    <Sparkles className="w-5 h-5 text-amber-500" />
                  </div>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-zinc-950 rounded-2xl border border-zinc-800">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-blue-500/10 rounded-lg flex items-center justify-center text-blue-500">
                          <Users className="w-4 h-4" />
                        </div>
                        <span className="text-sm text-zinc-300">Total Applicants</span>
                      </div>
                      <span className="font-bold text-white">{Object.values(briefApplications).flat().length}</span>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-zinc-950 rounded-2xl border border-zinc-800">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-emerald-500/10 rounded-lg flex items-center justify-center text-emerald-500">
                          <CheckCircle className="w-4 h-4" />
                        </div>
                        <span className="text-sm text-zinc-300">Completed Briefs</span>
                      </div>
                      <span className="font-bold text-white">{briefs.filter(b => b.status === 'completed').length}</span>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-zinc-950 rounded-2xl border border-zinc-800">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-amber-500/10 rounded-lg flex items-center justify-center text-amber-500">
                          <Clock className="w-4 h-4" />
                        </div>
                        <span className="text-sm text-zinc-300">Draft Briefs</span>
                      </div>
                      <span className="font-bold text-white">{briefs.filter(b => b.status === 'draft').length}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-zinc-900 border border-zinc-800 rounded-[32px] p-8">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xl font-bold">Recent Activity</h3>
                    <Clock className="w-5 h-5 text-zinc-500" />
                  </div>
                  <div className="space-y-6">
                    {recentActivity.map((activity, i) => (
                      <div key={i} className="flex items-start space-x-4">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                          activity.type === 'application' ? 'bg-blue-500/10 text-blue-500' :
                          activity.type === 'task' ? 'bg-emerald-500/10 text-emerald-500' :
                          activity.type === 'pitch' ? 'bg-purple-500/10 text-purple-500' :
                          'bg-amber-500/10 text-amber-500'
                        }`}>
                          {activity.type === 'application' && <FileText className="w-5 h-5" />}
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
                        {activity.status && (
                          <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full border ${
                            activity.status === 'pending' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' :
                            activity.status === 'accepted' || activity.status === 'completed' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' :
                            'bg-zinc-500/10 text-zinc-500 border-zinc-500/20'
                          }`}>
                            {activity.status}
                          </span>
                        )}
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
              </div>

              {/* Favorites Summary */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-[32px] p-8 mb-12">
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h3 className="text-xl font-bold">Favorite Creators</h3>
                    <p className="text-sm text-zinc-500 mt-1">Quick access to your preferred talent</p>
                  </div>
                  <button 
                    onClick={() => setActiveTab('favorites')}
                    className="text-emerald-500 text-sm font-semibold hover:text-emerald-400 flex items-center space-x-1"
                  >
                    <span>View All</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
                
                {favoritedCreators.length === 0 ? (
                  <div className="text-center py-8 bg-zinc-950 rounded-2xl border border-dashed border-zinc-800">
                    <Heart className="w-10 h-10 text-zinc-800 mx-auto mb-3" />
                    <p className="text-zinc-500 text-sm">No favorite creators yet. Browse the marketplace to find talent!</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                    {favoritedCreators.slice(0, 6).map((creator) => (
                      <div key={creator.uid} className="group relative">
                        <div className="aspect-square rounded-2xl overflow-hidden border border-zinc-800 group-hover:border-emerald-500/50 transition-all">
                          <img
                            src={creator.photoURL || `https://picsum.photos/seed/${creator.uid}/200/200`}
                            alt={creator.displayName}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                          <div className="absolute bottom-0 left-0 right-0 p-3 translate-y-2 group-hover:translate-y-0 opacity-0 group-hover:opacity-100 transition-all">
                            <p className="text-xs font-bold text-white truncate">{creator.displayName}</p>
                            <p className="text-[10px] text-emerald-500 font-mono uppercase">{creator.category}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden">
                <div className="p-8 border-b border-zinc-800 flex items-center justify-between">
                  <h2 className="text-xl font-bold">Your Campaign Briefs</h2>
                  <button className="text-emerald-500 text-sm font-semibold hover:text-emerald-400">View All</button>
                </div>
                <div className="p-8">
                  {briefs.length === 0 ? (
                    <div className="text-center py-12">
                      <FileText className="w-12 h-12 text-zinc-800 mx-auto mb-4" />
                      <p className="text-zinc-500">No content available yet. Start your first campaign!</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4">
                      {briefs.map((brief) => (
                        <div key={brief.id} className="bg-zinc-950 rounded-2xl border border-zinc-800 hover:border-emerald-500/30 transition-all overflow-hidden">
                          <div 
                            className="p-6 cursor-pointer"
                            onClick={() => setExpandedBrief(expandedBrief === brief.id ? null : brief.id || null)}
                          >
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                              <div>
                                <h3 className="text-lg font-bold text-white mb-1">{brief.title}</h3>
                                <p className="text-sm text-zinc-500 line-clamp-1 mb-3">{brief.description}</p>
                                <div className="flex flex-wrap gap-4">
                                  <div className="flex items-center space-x-2 text-xs text-zinc-400">
                                    <DollarSign className="w-3 h-3" />
                                    <span>Budget: ${brief.budget}</span>
                                  </div>
                                  <div className="flex items-center space-x-2 text-xs text-zinc-400">
                                    <Calendar className="w-3 h-3" />
                                    <span>Deadline: {new Date(brief.deadline).toLocaleDateString()}</span>
                                  </div>
                                  <div className="flex items-center space-x-2 text-xs text-emerald-500 font-bold">
                                    <Users className="w-3 h-3" />
                                    <span>{briefApplications[brief.id!]?.length || 0} Applicants</span>
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center space-x-4">
                                <div className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                  brief.status === 'active' ? 'bg-emerald-500/10 text-emerald-500' :
                                  brief.status === 'completed' ? 'bg-blue-500/10 text-blue-500' :
                                  'bg-zinc-500/10 text-zinc-500'
                                }`}>
                                  {brief.status}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Applicants List */}
                          <AnimatePresence>
                            {expandedBrief === brief.id && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                className="border-t border-zinc-800 bg-zinc-900/30"
                              >
                                <div className="p-6 space-y-4">
                                  <h4 className="text-xs font-mono uppercase tracking-widest text-zinc-500 mb-4">Applicants</h4>
                                  {(!briefApplications[brief.id!] || briefApplications[brief.id!].length === 0) ? (
                                    <p className="text-sm text-zinc-600 italic">No applications yet.</p>
                                  ) : (
                                    <div className="grid grid-cols-1 gap-3">
                                      {briefApplications[brief.id!].map((app) => (
                                        <div key={app.id} className="flex items-center justify-between p-4 bg-zinc-950 rounded-xl border border-zinc-800">
                                          <div className="flex items-center space-x-4">
                                            <div className="w-10 h-10 bg-zinc-900 rounded-full flex items-center justify-center border border-zinc-800">
                                              <UserIcon className="w-5 h-5 text-zinc-600" />
                                            </div>
                                            <div>
                                              <div className="font-bold text-white">{app.name}</div>
                                              <div className="text-xs text-zinc-500">{app.socialHandle} • {app.city}</div>
                                            </div>
                                          </div>
                                          <div className="flex items-center space-x-3">
                                            <a 
                                              href={app.portfolioUrl} 
                                              target="_blank" 
                                              rel="noopener noreferrer"
                                              className="p-2 text-zinc-400 hover:text-emerald-500 transition-colors"
                                              title="View Portfolio"
                                            >
                                              <ExternalLink className="w-4 h-4" />
                                            </a>
                                            {app.uid && (
                                              <MessageButton 
                                                recipientId={app.uid} 
                                                currentUserId={user.uid}
                                                briefId={brief.id} 
                                                className="bg-zinc-900 hover:bg-zinc-800 text-zinc-300 px-3 py-1.5 rounded-lg text-xs font-bold border border-zinc-800"
                                              />
                                            )}
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ) : activeTab === 'tasks' ? (
            <motion.div
              key="tasks"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <div className="bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden">
                <div className="p-8 border-b border-zinc-800 flex items-center justify-between">
                  <h2 className="text-xl font-bold">Assigned Tasks</h2>
                  <div className="flex items-center space-x-2 text-sm text-zinc-500">
                    <CheckSquare className="w-4 h-4" />
                    <span>{tasks.length} Total Tasks</span>
                  </div>
                </div>
                <div className="p-8">
                  {tasks.length === 0 ? (
                    <div className="text-center py-12">
                      <CheckSquare className="w-12 h-12 text-zinc-800 mx-auto mb-4" />
                      <p className="text-zinc-500">No tasks assigned yet. Start assigning tasks to creators!</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4">
                      {tasks.map((task) => {
                        const creator = creators.find(c => c.uid === task.creatorId);
                        return (
                          <div key={task.id} className="bg-zinc-950 rounded-2xl border border-zinc-800 p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
                            <div className="flex-1">
                              <div className="flex items-center space-x-3 mb-2">
                                <h3 className="text-lg font-bold text-white">{task.title}</h3>
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                  task.status === 'completed' ? 'bg-emerald-500/10 text-emerald-500' :
                                  task.status === 'in-progress' ? 'bg-blue-500/10 text-blue-500' :
                                  task.status === 'review' ? 'bg-amber-500/10 text-amber-500' :
                                  task.status === 'cancelled' ? 'bg-red-500/10 text-red-500' :
                                  'bg-zinc-500/10 text-zinc-500'
                                }`}>
                                  {task.status}
                                </span>
                              </div>
                              <p className="text-sm text-zinc-400 mb-4 line-clamp-2">{task.description}</p>
                              <div className="flex flex-wrap gap-4">
                                <div className="flex items-center space-x-2 text-xs text-zinc-500">
                                  <UserIcon className="w-3.5 h-3.5" />
                                  <span>Creator: {creator?.displayName || 'Unknown'}</span>
                                </div>
                                <div className="flex items-center space-x-2 text-xs text-zinc-500">
                                  <Calendar className="w-3.5 h-3.5" />
                                  <span>Deadline: {new Date(task.deadline).toLocaleDateString()}</span>
                                </div>
                                <div className="flex items-center space-x-2 text-xs text-zinc-500">
                                  <DollarSign className="w-3.5 h-3.5" />
                                  <span>Budget: ${task.budget}</span>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              {task.status !== 'completed' && task.status !== 'cancelled' && (
                                <button
                                  onClick={() => handleUpdateTaskStatus(task.id!, 'cancelled')}
                                  className="px-4 py-2 bg-red-500/10 text-red-500 hover:bg-red-500/20 rounded-xl text-xs font-bold transition-all"
                                >
                                  Cancel
                                </button>
                              )}
                              <MessageButton 
                                recipientId={task.creatorId} 
                                currentUserId={user.uid}
                                className="bg-zinc-900 hover:bg-zinc-800 text-white px-4 py-2 rounded-xl text-xs font-bold border border-zinc-800 transition-all"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ) : activeTab === 'pitches' ? (
            <motion.div
              key="pitches"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden">
                <div className="p-8 border-b border-zinc-800">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-2xl font-bold text-white mb-2">Pitches Received</h2>
                      <p className="text-zinc-400 text-sm">Review and manage pitches from creators.</p>
                    </div>
                  </div>
                </div>
                <div className="p-8">
                  {pitches.length === 0 ? (
                    <div className="text-center py-12">
                      <Send className="w-12 h-12 text-zinc-700 mx-auto mb-4" />
                      <p className="text-zinc-500">No pitches received yet.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-6">
                      {pitches.map((pitch) => {
                        const creator = creators.find(c => c.uid === pitch.creatorId);
                        return (
                          <div key={pitch.id} className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                            <div className="space-y-4 flex-1">
                              <div className="flex items-center gap-3">
                                <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                  pitch.status === 'accepted' ? 'bg-emerald-500/10 text-emerald-500' :
                                  pitch.status === 'rejected' ? 'bg-red-500/10 text-red-500' :
                                  'bg-amber-500/10 text-amber-500'
                                }`}>
                                  {pitch.status}
                                </span>
                                <h3 className="text-lg font-bold text-white">{pitch.title}</h3>
                              </div>
                              <p className="text-zinc-400 text-sm line-clamp-2">{pitch.description}</p>
                              <div className="flex flex-wrap items-center gap-4">
                                <div className="flex items-center space-x-2 text-xs text-zinc-500">
                                  <UserIcon className="w-3.5 h-3.5" />
                                  <span>From: {creator?.displayName || 'Unknown Creator'}</span>
                                </div>
                                <div className="flex items-center space-x-2 text-xs text-zinc-500">
                                  <DollarSign className="w-3.5 h-3.5" />
                                  <span>Proposed Budget: ${pitch.budget}</span>
                                </div>
                                <div className="flex items-center space-x-2 text-xs text-zinc-500">
                                  <Calendar className="w-3.5 h-3.5" />
                                  <span>Sent: {new Date(pitch.createdAt).toLocaleDateString()}</span>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              {pitch.status === 'pending' && (
                                <>
                                  <button
                                    onClick={() => updatePitchStatus(pitch.id!, 'accepted')}
                                    className="px-4 py-2 bg-emerald-500 text-white hover:bg-emerald-600 rounded-xl text-xs font-bold transition-all"
                                  >
                                    Accept
                                  </button>
                                  <button
                                    onClick={() => updatePitchStatus(pitch.id!, 'rejected')}
                                    className="px-4 py-2 bg-red-500/10 text-red-500 hover:bg-red-500/20 rounded-xl text-xs font-bold transition-all"
                                  >
                                    Reject
                                  </button>
                                </>
                              )}
                              <MessageButton 
                                recipientId={pitch.creatorId} 
                                currentUserId={user.uid}
                                className="bg-zinc-900 hover:bg-zinc-800 text-white px-4 py-2 rounded-xl text-xs font-bold border border-zinc-800 transition-all"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ) : activeTab === 'profile' ? (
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
                      </div>
                      <div>
                        <h2 className="text-3xl font-bold text-white mb-1">{userData?.displayName}</h2>
                        <p className="text-zinc-500">{user.email}</p>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div className="space-y-1">
                          <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Location</label>
                          <p className="text-white font-medium">{userData?.city || 'Not set'}</p>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Phone</label>
                          <p className="text-white font-medium">{userData?.phone || 'Not set'}</p>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Bio</label>
                        <p className="text-zinc-400 text-sm leading-relaxed">{userData?.bio || 'No bio provided yet.'}</p>
                      </div>

                      <div className="pt-8">
                        <button 
                          onClick={() => setIsEditingProfile(true)}
                          className="w-full flex items-center justify-center space-x-2 bg-emerald-600 hover:bg-emerald-500 text-white py-4 rounded-xl font-semibold transition-all"
                        >
                          <UserIcon className="w-4 h-4" />
                          <span>Edit Profile</span>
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
                          <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">City</label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={profileForm.city}
                              onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                              className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500 outline-none transition-all"
                              placeholder="e.g. New York, NY"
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
                        <div className="space-y-2">
                          <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">Phone</label>
                          <input
                            type="tel"
                            value={profileForm.phone}
                            onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500 outline-none transition-all"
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
          ) : (
            <motion.div
              key="favorites"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                {favoritedCreators.length === 0 ? (
                  <div className="col-span-full text-center py-20 bg-zinc-900 rounded-[32px] border border-zinc-800">
                    <Heart className="w-12 h-12 text-zinc-800 mx-auto mb-4" />
                    <p className="text-zinc-500">You haven't favorited any creators yet.</p>
                    <Link to="/marketplace" className="text-emerald-500 font-bold hover:text-emerald-400 mt-4 inline-block">
                      Browse Marketplace
                    </Link>
                  </div>
                ) : (
                  favoritedCreators.map((creator) => (
                    <div key={creator.uid} className="bg-zinc-900 rounded-[32px] border border-zinc-800 overflow-hidden group hover:border-emerald-500/30 transition-all">
                      <div className="relative h-48">
                        <img 
                          src={creator.photoURL || `https://picsum.photos/seed/${creator.uid}/800/600`} 
                          alt={creator.displayName || ''} 
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          referrerPolicy="no-referrer"
                        />
                        <button
                          onClick={() => handleToggleFavorite(creator.uid)}
                          className="absolute top-4 right-4 p-2 bg-red-500 text-white rounded-xl shadow-lg"
                        >
                          <Heart className="w-4 h-4 fill-current" />
                        </button>
                      </div>
                      <div className="p-6">
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="text-xl font-bold text-white">{creator.displayName}</h3>
                          <div className="flex items-center space-x-1 text-amber-500">
                            <Star className="w-4 h-4 fill-current" />
                            <span className="text-sm font-bold">4.9</span>
                          </div>
                        </div>
                        <div className="flex items-center text-zinc-500 text-sm mb-4">
                          <MapPin className="w-4 h-4 mr-1" />
                          {creator.city || 'Local'}
                        </div>
                        <Link 
                          to="/marketplace" 
                          className="w-full block text-center bg-zinc-950 hover:bg-zinc-800 text-white py-3 rounded-xl font-bold border border-zinc-800 transition-all"
                        >
                          View Profile
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Task Assignment Modal */}
      <AnimatePresence>
        {isTaskModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsTaskModalOpen(false)}
              className="absolute inset-0 bg-zinc-950/90 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-xl bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden shadow-2xl"
            >
              <div className="p-8 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
                <h2 className="text-2xl font-bold">Assign New Task</h2>
                <button onClick={() => setIsTaskModalOpen(false)} className="p-2 hover:bg-zinc-800 rounded-xl transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>
              <form onSubmit={handleCreateTask} className="p-8 space-y-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">Select Creator</label>
                    <select
                      required
                      value={taskFormData.creatorId}
                      onChange={(e) => setTaskFormData({ ...taskFormData, creatorId: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500 outline-none transition-all"
                    >
                      <option value="">Choose a creator...</option>
                      {creators.map(creator => (
                        <option key={creator.uid} value={creator.uid}>{creator.displayName}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">Task Title</label>
                    <input
                      required
                      type="text"
                      placeholder="e.g., 30s TikTok Review"
                      value={taskFormData.title}
                      onChange={(e) => setTaskFormData({ ...taskFormData, title: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500 outline-none transition-all"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">Description</label>
                    <textarea
                      required
                      rows={4}
                      placeholder="Describe the deliverables and specific requirements..."
                      value={taskFormData.description}
                      onChange={(e) => setTaskFormData({ ...taskFormData, description: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500 outline-none transition-all resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">Budget ($)</label>
                      <input
                        required
                        type="number"
                        placeholder="150"
                        value={taskFormData.budget}
                        onChange={(e) => setTaskFormData({ ...taskFormData, budget: e.target.value })}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500 outline-none transition-all"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">Deadline</label>
                      <input
                        required
                        type="date"
                        value={taskFormData.deadline}
                        onChange={(e) => setTaskFormData({ ...taskFormData, deadline: e.target.value })}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500 outline-none transition-all"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">Link to Campaign (Optional)</label>
                    <select
                      value={taskFormData.campaignBriefId}
                      onChange={(e) => setTaskFormData({ ...taskFormData, campaignBriefId: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500 outline-none transition-all"
                    >
                      <option value="">No campaign linked</option>
                      {briefs.map(brief => (
                        <option key={brief.id} value={brief.id}>{brief.title}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="pt-4">
                  <button
                    disabled={isSubmittingTask}
                    type="submit"
                    className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-800 text-white py-4 rounded-2xl font-bold transition-all shadow-lg shadow-emerald-900/20"
                  >
                    {isSubmittingTask ? 'Assigning...' : 'Assign Task'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Create Brief Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-zinc-950/90 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden shadow-2xl"
            >
              <div className="p-8 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
                <h2 className="text-2xl font-bold">New Campaign Brief</h2>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-zinc-800 rounded-xl transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>
              <div className="p-8 pb-0">
                <label className="text-xs font-mono uppercase tracking-widest text-zinc-500 mb-4 block">Select a Template</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                  {CAMPAIGN_TEMPLATES.map((template) => (
                    <button
                      key={template.id}
                      type="button"
                      onClick={() => handleTemplateSelect(template)}
                      className={`p-3 rounded-xl border transition-all text-center group flex flex-col items-center justify-center space-y-2 ${
                        formData.type === template.id 
                          ? 'bg-emerald-600/10 border-emerald-500 text-emerald-500' 
                          : 'bg-zinc-950 border-zinc-800 text-zinc-500 hover:border-zinc-700'
                      }`}
                    >
                      <div className="text-[10px] font-bold leading-tight uppercase tracking-tighter">{template.name.split(' ')[0]}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Template Details Summary */}
              {CAMPAIGN_TEMPLATES.find(t => t.id === formData.type) && (
                <div className="px-8 pt-6">
                  <div className="bg-zinc-950/50 border border-zinc-800 rounded-2xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="flex items-center space-x-2">
                      <Globe className="w-4 h-4 text-emerald-500" />
                      <div className="text-[10px] uppercase tracking-widest text-zinc-500">
                        <div className="font-bold text-zinc-400">{CAMPAIGN_TEMPLATES.find(t => t.id === formData.type)?.platform}</div>
                        Platform
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Clock className="w-4 h-4 text-emerald-500" />
                      <div className="text-[10px] uppercase tracking-widest text-zinc-500">
                        <div className="font-bold text-zinc-400">{CAMPAIGN_TEMPLATES.find(t => t.id === formData.type)?.estimatedTurnaround}</div>
                        Turnaround
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Package className="w-4 h-4 text-emerald-500" />
                      <div className="text-[10px] uppercase tracking-widest text-zinc-500">
                        <div className="font-bold text-zinc-400">{CAMPAIGN_TEMPLATES.find(t => t.id === formData.type)?.deliverables.length} Items</div>
                        Deliverables
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="w-4 h-4 text-emerald-500" />
                      <div className="text-[10px] uppercase tracking-widest text-zinc-500">
                        <div className="font-bold text-zinc-400">{CAMPAIGN_TEMPLATES.find(t => t.id === formData.type)?.category}</div>
                        Goal
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <form onSubmit={handleCreateBrief} className="p-8 space-y-6 max-h-[50vh] overflow-y-auto custom-scrollbar">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">Campaign Details</label>
                  <button
                    type="button"
                    onClick={optimizeBrief}
                    disabled={isOptimizing || !formData.description}
                    className="flex items-center space-x-2 text-[10px] font-bold uppercase tracking-widest text-emerald-500 hover:text-emerald-400 transition-colors disabled:opacity-50"
                  >
                    <Sparkles className={`w-3 h-3 ${isOptimizing ? 'animate-pulse' : ''}`} />
                    <span>{isOptimizing ? 'Optimizing...' : 'AI Optimize Brief'}</span>
                  </button>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">Campaign Title</label>
                  <input
                    required
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500 outline-none transition-all"
                    placeholder="e.g. Summer Collection Showcase"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">Description</label>
                  <textarea
                    required
                    rows={3}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500 outline-none transition-all resize-none"
                    placeholder="Describe your campaign goals..."
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">Requirements</label>
                  <textarea
                    required
                    rows={3}
                    value={formData.requirements}
                    onChange={(e) => setFormData({ ...formData, requirements: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500 outline-none transition-all resize-none"
                    placeholder="List specific requirements (e.g. 15s video, vertical format)..."
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">Budget ($)</label>
                    <input
                      required
                      type="number"
                      value={formData.budget}
                      onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500 outline-none transition-all"
                      placeholder="500"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">Deadline</label>
                    <input
                      required
                      type="date"
                      value={formData.deadline}
                      onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500 outline-none transition-all"
                    />
                  </div>
                </div>
                <button
                  disabled={isSubmitting}
                  type="submit"
                  className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-800 text-white py-4 rounded-2xl font-bold transition-all shadow-lg shadow-emerald-900/20"
                >
                  {isSubmitting ? 'Creating...' : 'Post Campaign Brief'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
