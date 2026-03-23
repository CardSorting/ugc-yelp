import { useState, useEffect } from 'react';
import { auth } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LayoutDashboard, 
  Users as UsersIcon, 
  FileText, 
  UserCheck, 
  DollarSign, 
  LogIn, 
  AlertCircle, 
  Search,
  MoreVertical,
  CheckCircle2,
  XCircle,
  Clock,
  ExternalLink,
  Plus,
  Instagram,
  Twitter,
  Globe,
  Phone,
  Mail,
  MapPin,
  X,
  Layers
} from 'lucide-react';
import { 
  signIn, 
  subscribeToUser, 
  getAllUsers, 
  updateUserRole,
  getAllLeads,
  updateLeadStatus,
  getAllCreatorApplications,
  updateApplicationStatus,
  createPayment,
  getAllCampaignBriefs,
  updateCampaignBriefStatus,
  getAllAdTemplates,
  createAdTemplate
} from '../firebaseService';
import { User, Lead, CreatorApplication, Payment, CampaignBrief, AdTemplate } from '../types';
import { Link } from 'react-router-dom';

export default function AdminDashboardPage() {
  const [user, setUser] = useState(auth.currentUser);
  const [userData, setUserData] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'users' | 'leads' | 'applications' | 'payments' | 'briefs' | 'templates'>('users');
  
  // Data State
  const [users, setUsers] = useState<User[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [applications, setApplications] = useState<CreatorApplication[]>([]);
  const [briefs, setBriefs] = useState<CampaignBrief[]>([]);
  const [templates, setTemplates] = useState<AdTemplate[]>([]);
  
  // UI State
  const [searchQuery, setSearchQuery] = useState('');
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [selectedCreator, setSelectedCreator] = useState<User | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentDesc, setPaymentDesc] = useState('');
  const [isAppModalOpen, setIsAppModalOpen] = useState(false);
  const [selectedApp, setSelectedApp] = useState<CreatorApplication | null>(null);
  const [appSortField, setAppSortField] = useState<'status' | 'createdAt' | 'name'>('createdAt');
  const [appSortOrder, setAppSortOrder] = useState<'asc' | 'desc'>('desc');
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [newTemplate, setNewTemplate] = useState<Omit<AdTemplate, 'id'>>({
    name: '',
    description: '',
    price: 0,
    platform: 'Instagram',
    type: 'Video'
  });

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
      return () => unsubUser();
    }
  }, [user]);

  useEffect(() => {
    if (userData?.role === 'admin') {
      const unsubUsers = getAllUsers(setUsers);
      const unsubLeads = getAllLeads(setLeads);
      const unsubApps = getAllCreatorApplications(setApplications);
      const unsubBriefs = getAllCampaignBriefs(setBriefs);
      const unsubTemplates = getAllAdTemplates(setTemplates);
      
      return () => {
        unsubUsers();
        unsubLeads();
        unsubApps();
        unsubBriefs();
        unsubTemplates();
      };
    }
  }, [userData]);

  const handleUpdateRole = async (uid: string, role: User['role']) => {
    try {
      await updateUserRole(uid, role);
    } catch (error) {
      console.error('Failed to update role:', error);
    }
  };

  const handleUpdateLeadStatus = async (id: string, status: Lead['status']) => {
    try {
      await updateLeadStatus(id, status);
    } catch (error) {
      console.error('Failed to update lead status:', error);
    }
  };

  const handleUpdateAppStatus = async (id: string, status: CreatorApplication['status']) => {
    try {
      await updateApplicationStatus(id, status);
    } catch (error) {
      console.error('Failed to update app status:', error);
    }
  };

  const handleUpdateBriefStatus = async (id: string, status: CampaignBrief['status']) => {
    try {
      await updateCampaignBriefStatus(id, status);
    } catch (error) {
      console.error('Failed to update brief status:', error);
    }
  };

  const handleCreatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCreator) return;

    try {
      await createPayment({
        uid: selectedCreator.uid,
        amount: Number(paymentAmount),
        currency: 'USD',
        status: 'pending',
        description: paymentDesc
      });
      setIsPaymentModalOpen(false);
      setPaymentAmount('');
      setPaymentDesc('');
      setSelectedCreator(null);
    } catch (error) {
      console.error('Failed to create payment:', error);
    }
  };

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
          <h1 className="font-display text-4xl uppercase tracking-tighter mb-4">Admin Dashboard</h1>
          <p className="text-zinc-400 mb-8">Please log in with an administrator account to access this area.</p>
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

  if (userData?.role !== 'admin') {
    return (
      <div className="min-h-screen bg-zinc-950 pt-32 px-4">
        <div className="max-w-md mx-auto text-center">
          <div className="w-20 h-20 bg-red-500/10 rounded-3xl flex items-center justify-center mx-auto mb-8">
            <AlertCircle className="w-10 h-10 text-red-500" />
          </div>
          <h1 className="font-display text-4xl uppercase tracking-tighter mb-4">Access Denied</h1>
          <p className="text-zinc-400 mb-8">You do not have administrative privileges. Please use your role-specific dashboard.</p>
          <Link 
            to="/dashboard-redirect"
            className="w-full flex items-center justify-center space-x-3 bg-emerald-600 hover:bg-emerald-500 text-white py-4 rounded-2xl font-bold transition-all"
          >
            <span>Go to My Dashboard</span>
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
              <h1 className="font-display text-5xl uppercase tracking-tighter">Admin Console</h1>
              <span className="text-[10px] font-bold uppercase tracking-widest px-3 py-1 bg-red-500/10 text-red-500 border border-red-500/20 rounded-full">
                Admin
              </span>
            </div>
            <p className="text-zinc-500">Manage users, track leads, and oversee creator operations.</p>
          </div>
          <div className="flex bg-zinc-900 p-1 rounded-2xl border border-zinc-800 overflow-x-auto custom-scrollbar">
            {[
              { id: 'users', label: 'Users', icon: <UsersIcon className="w-4 h-4" /> },
              { id: 'leads', label: 'Leads', icon: <FileText className="w-4 h-4" /> },
              { id: 'applications', label: 'Applications', icon: <UserCheck className="w-4 h-4" /> },
              { id: 'briefs', label: 'Briefs', icon: <LayoutDashboard className="w-4 h-4" /> },
              { id: 'payments', label: 'Payments', icon: <DollarSign className="w-4 h-4" /> },
              { id: 'templates', label: 'Templates', icon: <Layers className="w-4 h-4" /> }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center space-x-2 px-6 py-2.5 rounded-xl text-sm font-semibold capitalize transition-all whitespace-nowrap ${
                  activeTab === tab.id 
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20' 
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mb-8 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
          <input
            type="text"
            placeholder={`Search ${activeTab}...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl pl-12 pr-4 py-4 text-white focus:border-emerald-500 outline-none transition-all"
          />
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'users' && (
            <motion.div
              key="users"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden"
            >
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 border-b border-zinc-800">
                      <th className="p-6 font-normal">User</th>
                      <th className="p-6 font-normal">UID</th>
                      <th className="p-6 font-normal">Role</th>
                      <th className="p-6 font-normal text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800">
                    {users.filter(u => u.displayName.toLowerCase().includes(searchQuery.toLowerCase()) || u.email.toLowerCase().includes(searchQuery.toLowerCase())).map((u) => (
                      <tr key={u.uid} className="group hover:bg-zinc-950/50 transition-colors">
                        <td className="p-6">
                          <div className="flex items-center space-x-4">
                            <img src={u.photoURL} alt="" className="w-10 h-10 rounded-xl object-cover" referrerPolicy="no-referrer" />
                            <div>
                              <div className="font-bold text-white">{u.displayName}</div>
                              <div className="text-sm text-zinc-500">{u.email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="p-6 text-xs font-mono text-zinc-600">{u.uid}</td>
                        <td className="p-6">
                          <select 
                            value={u.role}
                            onChange={(e) => handleUpdateRole(u.uid, e.target.value as any)}
                            className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-white focus:border-emerald-500 outline-none"
                          >
                            <option value="client">Client</option>
                            <option value="creator">Creator</option>
                            <option value="admin">Admin</option>
                          </select>
                        </td>
                        <td className="p-6 text-right">
                          <button 
                            onClick={() => {
                              setSelectedCreator(u);
                              setIsPaymentModalOpen(true);
                            }}
                            className="p-2 hover:bg-zinc-800 rounded-lg text-emerald-500 transition-colors"
                            title="Send Payment"
                          >
                            <DollarSign className="w-5 h-5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}

          {activeTab === 'leads' && (
            <motion.div
              key="leads"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-1 gap-4"
            >
              {leads.filter(l => l.businessName.toLowerCase().includes(searchQuery.toLowerCase()) || l.name.toLowerCase().includes(searchQuery.toLowerCase())).map((lead) => (
                <div key={lead.id} className="bg-zinc-900 border border-zinc-800 p-8 rounded-[32px] hover:border-emerald-500/30 transition-all">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div>
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-2xl font-bold text-white">{lead.businessName}</h3>
                        <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${
                          lead.status === 'new' ? 'bg-blue-500/10 text-blue-500' :
                          lead.status === 'contacted' ? 'bg-amber-500/10 text-amber-500' :
                          'bg-emerald-500/10 text-emerald-500'
                        }`}>
                          {lead.status}
                        </span>
                      </div>
                      <div className="flex items-center space-x-4 text-sm text-zinc-500 mb-4">
                        <span className="font-semibold text-zinc-300">{lead.name}</span>
                        <span>•</span>
                        <span>{lead.email}</span>
                        <span>•</span>
                        <span>{new Date(lead.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="text-zinc-400 leading-relaxed">{lead.message}</p>
                    </div>
                    <div className="flex flex-col space-y-2">
                      <select 
                        value={lead.status}
                        onChange={(e) => handleUpdateLeadStatus(lead.id!, e.target.value as any)}
                        className="bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2 text-sm font-bold text-white focus:border-emerald-500 outline-none"
                      >
                        <option value="new">Mark as New</option>
                        <option value="contacted">Mark as Contacted</option>
                        <option value="closed">Mark as Closed</option>
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </motion.div>
          )}

          {activeTab === 'applications' && (
            <motion.div
              key="applications"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 bg-zinc-900/50 border border-zinc-800 p-4 rounded-2xl">
                <div className="flex items-center space-x-4">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Sort By:</span>
                  <div className="flex bg-zinc-950 p-1 rounded-xl border border-zinc-800">
                    {[
                      { id: 'name', label: 'Name' },
                      { id: 'status', label: 'Status' },
                      { id: 'createdAt', label: 'Date' }
                    ].map((sort) => (
                      <button
                        key={sort.id}
                        onClick={() => {
                          if (appSortField === sort.id) {
                            setAppSortOrder(appSortOrder === 'asc' ? 'desc' : 'asc');
                          } else {
                            setAppSortField(sort.id as any);
                            setAppSortOrder('asc');
                          }
                        }}
                        className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                          appSortField === sort.id 
                            ? 'bg-emerald-600 text-white' 
                            : 'text-zinc-500 hover:text-white'
                        }`}
                      >
                        {sort.label}
                        {appSortField === sort.id && (
                          <span className="ml-2 opacity-50">{appSortOrder === 'asc' ? '↑' : '↓'}</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
                  Total Applications: {applications.length}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {applications
                  .filter(a => a.name.toLowerCase().includes(searchQuery.toLowerCase()) || a.city.toLowerCase().includes(searchQuery.toLowerCase()))
                  .sort((a, b) => {
                    let comparison = 0;
                    if (appSortField === 'name') {
                      comparison = a.name.localeCompare(b.name);
                    } else if (appSortField === 'status') {
                      comparison = a.status.localeCompare(b.status);
                    } else if (appSortField === 'createdAt') {
                      comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
                    }
                    return appSortOrder === 'asc' ? comparison : -comparison;
                  })
                  .map((app) => (
                <div key={app.id} className="bg-zinc-900 border border-zinc-800 p-8 rounded-[32px] hover:border-emerald-500/30 transition-all">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                    <div className="flex-grow">
                      <div className="flex items-center space-x-4 mb-4">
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
                          <h3 className="text-2xl font-bold text-white">{app.name}</h3>
                          <div className="flex items-center space-x-3 text-sm text-zinc-500">
                            <span>{app.city}</span>
                            <span>•</span>
                            <span>{app.socialHandle}</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-6">
                        <div>
                          <h4 className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-2">Experience</h4>
                          <p className="text-sm text-zinc-400">{app.experience}</p>
                        </div>
                        <div className="flex flex-col space-y-3">
                          <div className="flex items-center space-x-2 text-sm text-zinc-400">
                            <FileText className="w-4 h-4" />
                            <span>{app.email}</span>
                          </div>
                          <div className="flex items-center space-x-2 text-sm text-zinc-400">
                            <ExternalLink className="w-4 h-4" />
                            <a href={app.portfolioUrl} target="_blank" rel="noopener noreferrer" className="text-emerald-500 hover:underline">View Portfolio</a>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex flex-col space-y-3 lg:w-48">
                      <button 
                        onClick={() => {
                          setSelectedApp(app);
                          setIsAppModalOpen(true);
                        }}
                        className="w-full bg-zinc-950 border border-zinc-800 text-zinc-300 py-3 rounded-xl font-bold transition-all hover:bg-zinc-900 mb-1"
                      >
                        View Full Profile
                      </button>
                      <button 
                        onClick={() => handleUpdateAppStatus(app.id!, 'accepted')}
                        className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-3 rounded-xl font-bold transition-all"
                      >
                        Accept Creator
                      </button>
                      <button 
                        onClick={() => handleUpdateAppStatus(app.id!, 'rejected')}
                        className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-400 py-3 rounded-xl font-bold transition-all"
                      >
                        Reject
                      </button>
                      <button 
                        onClick={() => handleUpdateAppStatus(app.id!, 'reviewed')}
                        className="w-full bg-zinc-950 border border-zinc-800 text-zinc-500 py-3 rounded-xl font-bold transition-all"
                      >
                        Mark Reviewed
                      </button>
                    </div>
                  </div>
                </div>
              ))}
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
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 border-b border-zinc-800">
                      <th className="p-6 font-normal">Campaign</th>
                      <th className="p-6 font-normal">Budget</th>
                      <th className="p-6 font-normal">Deadline</th>
                      <th className="p-6 font-normal">Status</th>
                      <th className="p-6 font-normal text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800">
                    {briefs.filter(b => b.title.toLowerCase().includes(searchQuery.toLowerCase())).map((brief) => (
                      <tr key={brief.id} className="group hover:bg-zinc-950/50 transition-colors">
                        <td className="p-6">
                          <div>
                            <div className="font-bold text-white">{brief.title}</div>
                            <div className="text-sm text-zinc-500 line-clamp-1">{brief.description}</div>
                          </div>
                        </td>
                        <td className="p-6 font-mono text-emerald-500">${brief.budget}</td>
                        <td className="p-6 text-sm text-zinc-400">
                          {new Date(brief.deadline).toLocaleDateString()}
                        </td>
                        <td className="p-6">
                          <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${
                            brief.status === 'active' ? 'bg-emerald-500/10 text-emerald-500' :
                            brief.status === 'completed' ? 'bg-blue-500/10 text-blue-500' :
                            'bg-zinc-500/10 text-zinc-500'
                          }`}>
                            {brief.status}
                          </span>
                        </td>
                        <td className="p-6 text-right">
                          <select 
                            value={brief.status}
                            onChange={(e) => handleUpdateBriefStatus(brief.id!, e.target.value as any)}
                            className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-white focus:border-emerald-500 outline-none"
                          >
                            <option value="active">Active</option>
                            <option value="completed">Completed</option>
                            <option value="draft">Draft</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}

          {activeTab === 'payments' && (
            <motion.div
              key="payments"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-zinc-900 border border-zinc-800 rounded-[32px] p-12 text-center"
            >
              <DollarSign className="w-16 h-16 text-zinc-800 mx-auto mb-6" />
              <h2 className="text-2xl font-bold text-white mb-4">Payment Management</h2>
              <p className="text-zinc-500 max-w-md mx-auto mb-8">
                To issue a payment, select a user from the Users tab and click the dollar icon.
              </p>
              <button 
                onClick={() => setActiveTab('users')}
                className="bg-emerald-600 hover:bg-emerald-500 text-white px-8 py-3 rounded-xl font-bold transition-all"
              >
                Go to Users
              </button>
            </motion.div>
          )}

          {activeTab === 'templates' && (
            <motion.div
              key="templates"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <div className="flex justify-between items-center bg-zinc-900/50 border border-zinc-800 p-6 rounded-3xl">
                <div>
                  <h2 className="text-2xl font-bold text-white uppercase tracking-tighter">Ad Templates</h2>
                  <p className="text-zinc-500 text-sm">Manage pre-set templates for businesses to buy.</p>
                </div>
                <button
                  onClick={() => setIsTemplateModalOpen(true)}
                  className="flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 rounded-2xl font-bold transition-all shadow-lg shadow-emerald-900/20"
                >
                  <Plus className="w-5 h-5" />
                  <span>Add Template</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {templates.map((template) => (
                  <div key={template.id} className="bg-zinc-900 border border-zinc-800 rounded-[32px] p-8 hover:border-emerald-500/30 transition-all group">
                    <div className="flex justify-between items-start mb-6">
                      <span className="px-3 py-1 bg-zinc-950 border border-zinc-800 rounded-full text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                        {template.platform} • {template.type}
                      </span>
                      <span className="text-2xl font-bold text-emerald-500 tracking-tighter">${template.price}</span>
                    </div>
                    <h3 className="text-xl font-bold text-white mb-3 group-hover:text-emerald-500 transition-colors">{template.name}</h3>
                    <p className="text-zinc-500 text-sm leading-relaxed mb-6 line-clamp-3">{template.description}</p>
                    <div className="flex items-center space-x-2 text-zinc-600">
                      <Clock className="w-4 h-4" />
                      <span className="text-[10px] font-mono uppercase tracking-widest">Standard Delivery</span>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Payment Modal */}
      <AnimatePresence>
        {isPaymentModalOpen && selectedCreator && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsPaymentModalOpen(false)}
              className="absolute inset-0 bg-zinc-950/90 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden shadow-2xl"
            >
              <div className="p-8 border-b border-zinc-800 flex items-center justify-between">
                <h2 className="text-2xl font-bold">Issue Payment</h2>
                <button onClick={() => setIsPaymentModalOpen(false)} className="p-2 hover:bg-zinc-800 rounded-xl transition-colors">
                  <XCircle className="w-6 h-6" />
                </button>
              </div>
              <form onSubmit={handleCreatePayment} className="p-8 space-y-6">
                <div className="flex items-center space-x-4 p-4 bg-zinc-950 rounded-2xl border border-zinc-800">
                  <img src={selectedCreator.photoURL} alt="" className="w-10 h-10 rounded-xl" referrerPolicy="no-referrer" />
                  <div>
                    <div className="font-bold text-white">{selectedCreator.displayName}</div>
                    <div className="text-xs text-zinc-500">{selectedCreator.email}</div>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">Amount ($)</label>
                  <input
                    required
                    type="number"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500 outline-none transition-all"
                    placeholder="0.00"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-mono uppercase tracking-widest text-zinc-500">Description</label>
                  <input
                    required
                    type="text"
                    value={paymentDesc}
                    onChange={(e) => setPaymentDesc(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-emerald-500 outline-none transition-all"
                    placeholder="e.g. Campaign Payout - Summer Collection"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-4 rounded-2xl font-bold transition-all shadow-lg shadow-emerald-900/20"
                >
                  Confirm Payment
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      
      {/* Creator Profile Modal */}
      <AnimatePresence>
        {isAppModalOpen && selectedApp && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAppModalOpen(false)}
              className="absolute inset-0 bg-zinc-950/90 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden shadow-2xl"
            >
              <div className="p-8 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
                <div>
                  <h2 className="text-2xl font-bold text-white">{selectedApp.name}</h2>
                  <p className="text-zinc-500 text-sm">Creator Application Profile</p>
                </div>
                <button onClick={() => setIsAppModalOpen(false)} className="p-2 hover:bg-zinc-800 rounded-xl transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>
              
              <div className="p-8 max-h-[70vh] overflow-y-auto custom-scrollbar space-y-8">
                {/* Contact Info */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h3 className="text-xs font-mono uppercase tracking-widest text-zinc-500">Contact Information</h3>
                    <div className="space-y-3">
                      <div className="flex items-center space-x-3 text-zinc-300">
                        <Mail className="w-4 h-4 text-emerald-500" />
                        <span>{selectedApp.email}</span>
                      </div>
                      <div className="flex items-center space-x-3 text-zinc-300">
                        <Phone className="w-4 h-4 text-emerald-500" />
                        <span>{selectedApp.phone}</span>
                      </div>
                      <div className="flex items-center space-x-3 text-zinc-300">
                        <MapPin className="w-4 h-4 text-emerald-500" />
                        <span>{selectedApp.city}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <h3 className="text-xs font-mono uppercase tracking-widest text-zinc-500">Social & Links</h3>
                    <div className="space-y-3">
                      <div className="flex items-center space-x-3 text-zinc-300">
                        <Instagram className="w-4 h-4 text-emerald-500" />
                        <span>{selectedApp.socialHandle}</span>
                      </div>
                      <div className="flex items-center space-x-3 text-zinc-300">
                        <Globe className="w-4 h-4 text-emerald-500" />
                        <a 
                          href={selectedApp.portfolioUrl} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="text-emerald-500 hover:underline flex items-center space-x-1"
                        >
                          <span>Portfolio</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                      <div className="flex items-center space-x-3 text-zinc-300">
                        <Clock className="w-4 h-4 text-emerald-500" />
                        <span className="text-sm">Applied: {new Date(selectedApp.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Experience */}
                <div className="space-y-4">
                  <h3 className="text-xs font-mono uppercase tracking-widest text-zinc-500">Experience & Bio</h3>
                  <div className="bg-zinc-950 p-6 rounded-2xl border border-zinc-800 text-zinc-400 leading-relaxed">
                    {selectedApp.experience}
                  </div>
                </div>
                
                {/* Application Status */}
                <div className="flex items-center justify-between p-6 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl">
                  <div>
                    <div className="text-xs font-mono uppercase tracking-widest text-zinc-500 mb-1">Current Status</div>
                    <div className={`font-bold uppercase tracking-widest ${
                      selectedApp.status === 'pending' ? 'text-amber-500' :
                      selectedApp.status === 'accepted' ? 'text-emerald-500' :
                      'text-red-500'
                    }`}>
                      {selectedApp.status}
                    </div>
                  </div>
                  <div className="flex space-x-3">
                    {selectedApp.status !== 'accepted' && (
                      <button 
                        onClick={() => {
                          handleUpdateAppStatus(selectedApp.id!, 'accepted');
                          setIsAppModalOpen(false);
                        }}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2 rounded-xl font-bold transition-all text-sm"
                      >
                        Accept
                      </button>
                    )}
                    {selectedApp.status !== 'rejected' && (
                      <button 
                        onClick={() => {
                          handleUpdateAppStatus(selectedApp.id!, 'rejected');
                          setIsAppModalOpen(false);
                        }}
                        className="bg-zinc-800 hover:bg-zinc-700 text-zinc-400 px-6 py-2 rounded-xl font-bold transition-all text-sm"
                      >
                        Reject
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Template Modal */}
      <AnimatePresence>
        {isTemplateModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsTemplateModalOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-[40px] p-10 shadow-2xl"
            >
              <div className="flex justify-between items-center mb-8">
                <h2 className="font-display text-3xl uppercase tracking-tighter text-white">New Template</h2>
                <button onClick={() => setIsTemplateModalOpen(false)} className="p-2 hover:bg-zinc-800 rounded-full text-zinc-500 transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>
              
              <div className="space-y-6">
                <div>
                  <label className="block text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-2">Template Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Viral TikTok Hook"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-5 py-4 text-white focus:outline-none focus:border-emerald-500 transition-colors"
                    value={newTemplate.name}
                    onChange={(e) => setNewTemplate({ ...newTemplate, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-2">Description</label>
                  <textarea
                    placeholder="Describe what the business gets..."
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-5 py-4 text-white focus:outline-none focus:border-emerald-500 transition-colors h-32 resize-none"
                    value={newTemplate.description}
                    onChange={(e) => setNewTemplate({ ...newTemplate, description: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-2">Price ($)</label>
                    <input
                      type="number"
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-5 py-4 text-white focus:outline-none focus:border-emerald-500 transition-colors"
                      value={newTemplate.price}
                      onChange={(e) => setNewTemplate({ ...newTemplate, price: Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-2">Platform</label>
                    <select
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-5 py-4 text-white focus:outline-none focus:border-emerald-500 transition-colors appearance-none"
                      value={newTemplate.platform}
                      onChange={(e) => setNewTemplate({ ...newTemplate, platform: e.target.value as any })}
                    >
                      <option value="Instagram">Instagram</option>
                      <option value="TikTok">TikTok</option>
                      <option value="YouTube">YouTube</option>
                      <option value="Facebook">Facebook</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-2">Content Type</label>
                  <select
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-5 py-4 text-white focus:outline-none focus:border-emerald-500 transition-colors appearance-none"
                    value={newTemplate.type}
                    onChange={(e) => setNewTemplate({ ...newTemplate, type: e.target.value as any })}
                  >
                    <option value="Video">Video</option>
                    <option value="Post">Post</option>
                    <option value="Story">Story</option>
                    <option value="Reel">Reel</option>
                  </select>
                </div>
                <button
                  onClick={async () => {
                    await createAdTemplate(newTemplate);
                    setIsTemplateModalOpen(false);
                    setNewTemplate({ name: '', description: '', price: 0, platform: 'Instagram', type: 'Video' });
                  }}
                  className="w-full py-5 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-500 transition-all shadow-xl shadow-emerald-900/20 mt-4"
                >
                  Create Template
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
