import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Search, MapPin, Filter, Briefcase, Send, Star, Users, Globe } from 'lucide-react';
import { User, CampaignBrief } from '../types';
import { getClients, getCampaignBriefs, subscribeToUser } from '../firebaseService';
import PitchModal from '../components/PitchModal';
import { calculateDistance } from '../utils/geo';

interface ClientMarketplaceProps {
  currentUser: User;
}

const ClientMarketplace: React.FC<ClientMarketplaceProps> = ({ currentUser }) => {
  const [clients, setClients] = useState<User[]>([]);
  const [briefs, setBriefs] = useState<CampaignBrief[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClient, setSelectedClient] = useState<User | null>(null);
  const [isPitchModalOpen, setIsPitchModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [currentUserProfile, setCurrentUserProfile] = useState<User | null>(null);
  const [maxDistance, setMaxDistance] = useState<number>(100);
  const [useDistanceFilter, setUseDistanceFilter] = useState(false);

  useEffect(() => {
    const unsub = subscribeToUser(currentUser.uid, (data) => {
      setCurrentUserProfile(data);
    });
    return () => unsub();
  }, [currentUser.uid]);

  useEffect(() => {
    const unsubscribeClients = getClients((data) => {
      setClients(data);
      setIsLoading(false);
    });

    const unsubscribeBriefs = getCampaignBriefs((data) => {
      setBriefs(data);
    });

    return () => {
      unsubscribeClients();
      unsubscribeBriefs();
    };
  }, []);

  const filteredClients = clients.filter(client => {
    const matchesSearch = client.displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.bio?.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (!matchesSearch) return false;

    if (useDistanceFilter && currentUserProfile?.latitude && currentUserProfile?.longitude) {
      if (!client.latitude || !client.longitude) return false;
      const dist = calculateDistance(
        currentUserProfile.latitude!,
        currentUserProfile.longitude!,
        client.latitude,
        client.longitude
      );
      return dist <= maxDistance;
    }

    return true;
  });

  const getClientBriefs = (clientId: string) => {
    return briefs.filter(brief => brief.clientId === clientId);
  };

  const handlePitchClick = (client: User) => {
    setSelectedClient(client);
    setIsPitchModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-gray-50/50 pb-12">
      {/* Hero Section */}
      <div className="bg-white border-b border-gray-100 pt-8 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Business Marketplace</h1>
              <p className="mt-2 text-lg text-gray-600">Find brands looking for creators like you</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="relative flex-1 md:w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search brands or industries..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                />
              </div>
              <button className="p-2.5 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors">
                <Filter className="w-5 h-5 text-gray-600" />
              </button>
              <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2">
                <MapPin className="w-4 h-4 text-gray-400" />
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={useDistanceFilter}
                    onChange={(e) => setUseDistanceFilter(e.target.checked)}
                    className="w-4 h-4 accent-indigo-600"
                  />
                  <span className="text-sm text-gray-600">Near me</span>
                  {useDistanceFilter && (
                    <select
                      value={maxDistance}
                      onChange={(e) => setMaxDistance(Number(e.target.value))}
                      className="bg-transparent text-xs text-gray-600 outline-none cursor-pointer"
                    >
                      <option value={10}>10km</option>
                      <option value={25}>25km</option>
                      <option value={50}>50km</option>
                      <option value={100}>100km</option>
                      <option value={500}>500km</option>
                    </select>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredClients.map((client) => {
              const clientBriefs = getClientBriefs(client.uid);
              return (
                <motion.div
                  key={client.uid}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all overflow-hidden group"
                >
                  <div className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-2xl bg-indigo-50 flex items-center justify-center overflow-hidden border border-indigo-100">
                          {client.photoURL ? (
                            <img 
                              src={client.photoURL} 
                              alt={client.displayName} 
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <Briefcase className="w-8 h-8 text-indigo-600" />
                          )}
                        </div>
                        <div>
                          <h3 className="text-lg font-bold text-gray-900 group-hover:text-indigo-600 transition-colors">
                            {client.displayName}
                          </h3>
                          <div className="flex items-center gap-2 text-sm text-gray-500 mt-1">
                            <MapPin className="w-3.5 h-3.5" />
                            <span>{client.city || 'Remote'}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 bg-amber-50 text-amber-700 px-2 py-1 rounded-lg text-xs font-bold">
                        <Star className="w-3 h-3 fill-current" />
                        <span>4.9</span>
                      </div>
                    </div>

                    <p className="text-gray-600 text-sm line-clamp-2 mb-6 h-10">
                      {client.bio || 'This business is looking for creative partnerships with talented creators.'}
                    </p>

                    <div className="grid grid-cols-2 gap-4 mb-6">
                      <div className="bg-gray-50 rounded-xl p-3">
                        <div className="flex items-center gap-2 text-gray-500 text-xs font-medium mb-1">
                          <Briefcase className="w-3.5 h-3.5" />
                          <span>ACTIVE BRIEFS</span>
                        </div>
                        <span className="text-lg font-bold text-gray-900">{clientBriefs.length}</span>
                      </div>
                      <div className="bg-gray-50 rounded-xl p-3">
                        <div className="flex items-center gap-2 text-gray-500 text-xs font-medium mb-1">
                          <Users className="w-3.5 h-3.5" />
                          <span>CREATORS</span>
                        </div>
                        <span className="text-lg font-bold text-gray-900">12</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handlePitchClick(client)}
                        className="flex-1 bg-indigo-600 text-white px-4 py-2.5 rounded-xl font-bold text-sm hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 shadow-sm shadow-indigo-200"
                      >
                        <Send className="w-4 h-4" />
                        Pitch Services
                      </button>
                      <button className="p-2.5 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors">
                        <Globe className="w-5 h-5 text-gray-600" />
                      </button>
                    </div>
                  </div>

                  {clientBriefs.length > 0 && (
                    <div className="px-6 py-4 bg-gray-50 border-t border-gray-100">
                      <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Latest Brief</div>
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-bold text-gray-900 truncate">{clientBriefs[0].title}</div>
                          <div className="text-xs text-indigo-600 font-medium mt-0.5">${clientBriefs[0].budget} Budget</div>
                        </div>
                        <button className="text-xs font-bold text-indigo-600 hover:text-indigo-700 whitespace-nowrap">View All</button>
                      </div>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}

        {!isLoading && filteredClients.length === 0 && (
          <div className="text-center py-20">
            <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-bold text-gray-900">No businesses found</h3>
            <p className="text-gray-500 mt-1">Try adjusting your search terms</p>
          </div>
        )}
      </div>

      {selectedClient && (
        <PitchModal
          isOpen={isPitchModalOpen}
          onClose={() => setIsPitchModalOpen(false)}
          creatorId={currentUser.uid}
          client={selectedClient}
          briefs={getClientBriefs(selectedClient.uid)}
        />
      )}
    </div>
  );
};

export default ClientMarketplace;
