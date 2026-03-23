import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  Filter, 
  Star, 
  MapPin, 
  Calendar as CalendarIcon, 
  CheckCircle, 
  X, 
  ChevronRight, 
  CreditCard,
  Video,
  Image as ImageIcon,
  Layers,
  Clock,
  AlertCircle,
  Heart
} from 'lucide-react';
import { auth } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { 
  getCreators, 
  getAllAdTemplates, 
  createBooking, 
  getClientBookings,
  getCreatorBookings,
  createNotification,
  getBookingsByDateRange,
  toggleFavorite,
  getUserFavorites,
  subscribeToUser
} from '../firebaseService';
import { User, AdTemplate, Booking, Favorite } from '../types';
import { format } from 'date-fns';
import { calculateDistance } from '../utils/geo';

const CreatorMarketplace: React.FC = () => {
  const [user, setUser] = useState(auth.currentUser);
  const [creators, setCreators] = useState<User[]>([]);
  const [templates, setTemplates] = useState<AdTemplate[]>([]);
  const [filteredCreators, setFilteredCreators] = useState<User[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedCreator, setSelectedCreator] = useState<User | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<AdTemplate | null>(null);
  const [bookingDate, setBookingDate] = useState<string>('');
  const [creatorBookings, setCreatorBookings] = useState<Booking[]>([]);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<'popularity' | 'rating' | 'distance'>('popularity');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [allBookingsForFilter, setAllBookingsForFilter] = useState<Booking[]>([]);
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [currentUserProfile, setCurrentUserProfile] = useState<User | null>(null);
  const [maxDistance, setMaxDistance] = useState<number>(100); // Default 100km
  const [useDistanceFilter, setUseDistanceFilter] = useState(false);

  const categories = ['All', 'Lifestyle', 'Tech', 'Fashion', 'Food', 'Travel', 'Fitness'];

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (u) => {
      setUser(u);
    });
    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    const unsubscribeCreators = getCreators((data) => {
      setCreators(data);
      setFilteredCreators(data);
      setLoading(false);
    });

    const unsubscribeTemplates = getAllAdTemplates((data) => {
      setTemplates(data);
    });

    return () => {
      unsubscribeCreators();
      unsubscribeTemplates();
    };
  }, []);

  useEffect(() => {
    if (user) {
      const unsubscribe = getUserFavorites(user.uid, (data) => {
        setFavorites(data);
      });
      
      // Fetch current user profile for location
      const unsubscribeProfile = subscribeToUser(user.uid, (data) => {
        setCurrentUserProfile(data);
      });

      return () => {
        unsubscribe();
        unsubscribeProfile();
      };
    } else {
      setFavorites([]);
      setCurrentUserProfile(null);
    }
  }, [user]);

  useEffect(() => {
    if (dateFilter) {
      const start = new Date(dateFilter);
      start.setHours(0, 0, 0, 0);
      const end = new Date(dateFilter);
      end.setHours(23, 59, 59, 999);
      
      const unsubscribe = getBookingsByDateRange(start, end, (data) => {
        setAllBookingsForFilter(data);
      });
      return () => unsubscribe();
    } else {
      setAllBookingsForFilter([]);
    }
  }, [dateFilter]);

  useEffect(() => {
    let result = creators;

    if (searchTerm) {
      result = result.filter(c => 
        c.displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.bio?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.city?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (selectedCategory !== 'All') {
      result = result.filter(c => c.category === selectedCategory);
    }

    if (dateFilter) {
      const busyCreatorIds = new Set(allBookingsForFilter.map(b => b.creatorId));
      result = result.filter(c => !busyCreatorIds.has(c.uid));
    }

    if (useDistanceFilter && currentUserProfile?.latitude && currentUserProfile?.longitude) {
      result = result.filter(c => {
        if (!c.latitude || !c.longitude) return false;
        const dist = calculateDistance(
          currentUserProfile.latitude!,
          currentUserProfile.longitude!,
          c.latitude,
          c.longitude
        );
        return dist <= maxDistance;
      });
    }

    // Sorting
    result = [...result].sort((a, b) => {
      if (sortBy === 'rating') {
        return (b.rating || 0) - (a.rating || 0);
      }
      if (sortBy === 'distance' && currentUserProfile?.latitude && currentUserProfile?.longitude) {
        const distA = a.latitude && a.longitude ? calculateDistance(
          currentUserProfile.latitude,
          currentUserProfile.longitude,
          a.latitude,
          a.longitude
        ) : Infinity;
        const distB = b.latitude && b.longitude ? calculateDistance(
          currentUserProfile.latitude,
          currentUserProfile.longitude,
          b.latitude,
          b.longitude
        ) : Infinity;
        return distA - distB;
      }
      return (b.popularity || 0) - (a.popularity || 0);
    });

    setFilteredCreators(result);
  }, [searchTerm, selectedCategory, creators, sortBy, dateFilter, allBookingsForFilter]);

  useEffect(() => {
    if (selectedCreator && isBookingModalOpen) {
      const unsubscribe = getCreatorBookings(selectedCreator.uid, (data) => {
        setCreatorBookings(data);
      });
      return () => unsubscribe();
    } else {
      setCreatorBookings([]);
    }
  }, [selectedCreator, isBookingModalOpen]);

  const isSlotBooked = (dateStr: string) => {
    if (!dateStr) return false;
    const requestedDate = new Date(dateStr);
    return creatorBookings.some(b => {
      if (b.status !== 'confirmed' && b.status !== 'pending') return false;
      const existingDate = new Date(b.scheduledDate);
      // Check for overlap (within 1 hour)
      const diff = Math.abs(requestedDate.getTime() - existingDate.getTime());
      return diff < 60 * 60 * 1000; // 1 hour
    });
  };

  const handleBookCreator = async () => {
    if (!user || !selectedCreator || !selectedTemplate || !bookingDate) return;

    const newBooking: Omit<Booking, 'id'> = {
      clientId: user.uid,
      creatorId: selectedCreator.uid,
      templateId: selectedTemplate.id,
      scheduledDate: bookingDate,
      status: 'pending',
      paymentStatus: 'paid', // Simulating immediate payment for now
      amount: selectedTemplate.price,
      createdAt: new Date().toISOString(),
      notes: `Booking for ${selectedTemplate.name}`
    };

    try {
      await createBooking(newBooking);
      
      // In-app notifications
      try {
        // Notify Client
        await createNotification({
          uid: user.uid,
          title: 'Booking Confirmed',
          message: `Your booking with ${selectedCreator.displayName} for ${selectedTemplate.name} has been placed.`,
          type: 'success',
          read: false,
          createdAt: new Date().toISOString(),
          link: '/dashboard'
        });

        // Notify Creator
        await createNotification({
          uid: selectedCreator.uid,
          title: 'New Booking Received',
          message: `${user.displayName} has booked your ${selectedTemplate.name} service for ${new Date(bookingDate).toLocaleDateString()}.`,
          type: 'info',
          read: false,
          createdAt: new Date().toISOString(),
          link: '/creator-dashboard'
        });
      } catch (notifError) {
        console.error('Error creating notifications:', notifError);
      }

      setIsBookingModalOpen(false);
      setIsSuccessModalOpen(true);
      setSelectedCreator(null);
      setSelectedTemplate(null);
      setBookingDate('');
    } catch (error) {
      console.error('Error creating booking:', error);
    }
  };

  const handleToggleFavorite = async (creatorId: string) => {
    if (!user) return;
    try {
      await toggleFavorite(user.uid, creatorId);
    } catch (error) {
      console.error('Error toggling favorite:', error);
    }
  };

  const isFavorited = (creatorId: string) => {
    return favorites.some(f => f.creatorId === creatorId);
  };

  return (
    <div className="min-h-screen bg-stone-50 pt-20 pb-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-stone-900 mb-2">Creator Marketplace</h1>
          <p className="text-stone-600">Discover and book top creators for your brand campaigns.</p>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col lg:flex-row gap-4 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search creators by name, bio, or city..."
              className="w-full pl-10 pr-4 py-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex gap-2 overflow-x-auto pb-2 sm:pb-0 no-scrollbar">
              {categories.map(category => (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                    selectedCategory === category
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white text-stone-600 border border-stone-200 hover:border-emerald-500'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 bg-white border border-stone-200 rounded-xl px-3 py-2">
              <CalendarIcon className="w-4 h-4 text-stone-400" />
              <input 
                type="date"
                className="bg-transparent text-sm text-stone-600 outline-none cursor-pointer"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
              />
              {dateFilter && (
                <button onClick={() => setDateFilter('')} className="text-stone-400 hover:text-stone-600">
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            <div className="flex items-center gap-2 bg-white border border-stone-200 rounded-xl px-3 py-2">
              <Filter className="w-4 h-4 text-stone-400" />
              <select 
                className="bg-transparent text-sm text-stone-600 outline-none cursor-pointer pr-2"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
              >
                <option value="popularity">Popularity</option>
                <option value="rating">Highest Rating</option>
                <option value="distance">Distance</option>
              </select>
            </div>
            <div className="flex items-center gap-2 bg-white border border-stone-200 rounded-xl px-3 py-2">
              <MapPin className="w-4 h-4 text-stone-400" />
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={useDistanceFilter}
                  onChange={(e) => setUseDistanceFilter(e.target.checked)}
                  className="w-4 h-4 accent-emerald-600"
                />
                <span className="text-sm text-stone-600">Near me</span>
                {useDistanceFilter && (
                  <select
                    value={maxDistance}
                    onChange={(e) => setMaxDistance(Number(e.target.value))}
                    className="bg-transparent text-xs text-stone-600 outline-none cursor-pointer"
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

        {/* Creator Grid */}
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
          </div>
        ) : filteredCreators.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredCreators.map((creator) => (
              <motion.div
                key={creator.uid}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-2xl border border-stone-200 overflow-hidden hover:shadow-xl transition-all group"
              >
                <div className="aspect-[4/3] relative overflow-hidden">
                  <img
                    src={creator.photoURL || `https://picsum.photos/seed/${creator.uid}/400/300`}
                    alt={creator.displayName}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute top-3 right-3 flex gap-2">
                    {dateFilter && (
                      <div className="bg-emerald-500 text-white px-2 py-1 rounded-lg flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider shadow-lg">
                        <CheckCircle className="w-3 h-3" />
                        Available
                      </div>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleFavorite(creator.uid);
                      }}
                      className={`p-2 rounded-lg backdrop-blur-sm transition-all ${
                        isFavorited(creator.uid)
                          ? 'bg-red-500 text-white'
                          : 'bg-white/90 text-stone-400 hover:text-red-500'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${isFavorited(creator.uid) ? 'fill-current' : ''}`} />
                    </button>
                    <div className="bg-white/90 backdrop-blur-sm px-2 py-1 rounded-lg flex items-center gap-1 text-sm font-bold text-stone-900">
                      <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                      {creator.rating || '4.9'}
                    </div>
                  </div>
                </div>
                <div className="p-5">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h3 className="text-lg font-bold text-stone-900">{creator.displayName}</h3>
                      <p className="text-sm text-emerald-600 font-medium">{creator.category || 'Lifestyle'}</p>
                    </div>
                  </div>
                  <p className="text-sm text-stone-500 line-clamp-2 mb-4">
                    {creator.bio || 'Passionate creator focused on high-quality content and authentic storytelling.'}
                  </p>
                  <div className="flex items-center gap-4 text-sm text-stone-400 mb-6">
                    <div className="flex items-center gap-1">
                      <MapPin className="w-4 h-4" />
                      {creator.city || 'New York'}
                    </div>
                    <div className="flex items-center gap-1">
                      <Star className="w-4 h-4" />
                      {creator.popularity ? `${(creator.popularity / 1000).toFixed(1)}k` : '12.5k'}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedCreator(creator);
                      setIsBookingModalOpen(true);
                    }}
                    className="w-full py-3 bg-stone-900 text-white rounded-xl font-bold hover:bg-stone-800 transition-colors flex items-center justify-center gap-2"
                  >
                    View Templates & Book
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-20 bg-white rounded-3xl border border-stone-200">
            <div className="bg-stone-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8 text-stone-400" />
            </div>
            <h3 className="text-xl font-bold text-stone-900 mb-2">No creators found</h3>
            <p className="text-stone-500">Try adjusting your search or filters to find more creators.</p>
          </div>
        )}
      </div>

      {/* Booking Modal */}
      <AnimatePresence>
        {isBookingModalOpen && selectedCreator && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsBookingModalOpen(false)}
              className="absolute inset-0 bg-stone-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white w-full max-w-4xl max-h-[90vh] rounded-3xl shadow-2xl overflow-hidden flex flex-col"
            >
              <div className="p-6 border-b border-stone-100 flex justify-between items-center">
                <div className="flex items-center gap-4">
                  <img
                    src={selectedCreator.photoURL || `https://picsum.photos/seed/${selectedCreator.uid}/100/100`}
                    alt={selectedCreator.displayName}
                    className="w-12 h-12 rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div>
                    <h2 className="text-xl font-bold text-stone-900">Book {selectedCreator.displayName}</h2>
                    <p className="text-sm text-stone-500">Select a template and schedule your post</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsBookingModalOpen(false)}
                  className="p-2 hover:bg-stone-100 rounded-full transition-colors"
                >
                  <X className="w-6 h-6 text-stone-400" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Templates Section */}
                  <div>
                    <h3 className="text-lg font-bold text-stone-900 mb-4 flex items-center gap-2">
                      <Layers className="w-5 h-5 text-emerald-600" />
                      Available Templates
                    </h3>
                    <div className="space-y-4">
                      {templates.length > 0 ? (
                        templates.map(template => (
                          <button
                            key={template.id}
                            onClick={() => setSelectedTemplate(template)}
                            className={`w-full text-left p-4 rounded-2xl border-2 transition-all ${
                              selectedTemplate?.id === template.id
                                ? 'border-emerald-600 bg-emerald-50'
                                : 'border-stone-100 hover:border-emerald-200 bg-white'
                            }`}
                          >
                            <div className="flex justify-between items-start mb-2">
                              <span className="px-2 py-1 bg-stone-100 rounded text-[10px] font-bold uppercase tracking-wider text-stone-600">
                                {template.platform} • {template.type}
                              </span>
                              <span className="text-lg font-bold text-stone-900">${template.price}</span>
                            </div>
                            <h4 className="font-bold text-stone-900 mb-1">{template.name}</h4>
                            <p className="text-sm text-stone-500 line-clamp-2">{template.description}</p>
                          </button>
                        ))
                      ) : (
                        <div className="p-8 text-center bg-stone-50 rounded-2xl border border-dashed border-stone-200">
                          <p className="text-stone-500">No templates available for this creator.</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Scheduler & Payment Section */}
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-bold text-stone-900 mb-4 flex items-center gap-2">
                        <CalendarIcon className="w-5 h-5 text-emerald-600" />
                        Schedule Date
                      </h3>
                      <input
                        type="datetime-local"
                        min={new Date().toISOString().slice(0, 16)}
                        className={`w-full p-4 bg-stone-50 border rounded-2xl focus:ring-2 outline-none transition-all ${
                          isSlotBooked(bookingDate) 
                            ? 'border-red-500 focus:ring-red-500' 
                            : 'border-stone-200 focus:ring-emerald-500'
                        }`}
                        value={bookingDate}
                        onChange={(e) => setBookingDate(e.target.value)}
                      />
                      {isSlotBooked(bookingDate) && (
                        <p className="text-red-500 text-xs mt-2 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" />
                          This time slot is already booked. Please select another time.
                        </p>
                      )}
                    </div>

                    {selectedTemplate && (
                      <div className="bg-stone-900 rounded-2xl p-6 text-white">
                        <h3 className="text-lg font-bold mb-4">Order Summary</h3>
                        <div className="space-y-3 mb-6">
                          <div className="flex justify-between text-stone-400 text-sm">
                            <span>Template</span>
                            <span className="text-white">{selectedTemplate.name}</span>
                          </div>
                          <div className="flex justify-between text-stone-400 text-sm">
                            <span>Creator</span>
                            <span className="text-white">{selectedCreator.displayName}</span>
                          </div>
                          <div className="flex justify-between text-stone-400 text-sm">
                            <span>Date & Time</span>
                            <span className="text-white">{bookingDate ? format(new Date(bookingDate), 'MMM d, yyyy • HH:mm') : 'Not selected'}</span>
                          </div>
                          <div className="h-px bg-stone-800 my-2" />
                          <div className="flex justify-between text-lg font-bold">
                            <span>Total</span>
                            <span className="text-emerald-400">${selectedTemplate.price}</span>
                          </div>
                        </div>
                        <button
                          disabled={!bookingDate || isSlotBooked(bookingDate)}
                          onClick={handleBookCreator}
                          className="w-full py-4 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-500 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <CreditCard className="w-5 h-5" />
                          Pay & Confirm Booking
                        </button>
                        <p className="text-[10px] text-stone-500 text-center mt-4">
                          Secure payment powered by Stripe simulation.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Success Modal */}
      <AnimatePresence>
        {isSuccessModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-stone-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white p-8 rounded-3xl shadow-2xl max-w-sm w-full text-center"
            >
              <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle className="w-10 h-10 text-emerald-600" />
              </div>
              <h2 className="text-2xl font-bold text-stone-900 mb-2">Booking Confirmed!</h2>
              <p className="text-stone-500 mb-8">
                Your booking has been successfully placed. The creator will be notified immediately.
              </p>
              <button
                onClick={() => setIsSuccessModalOpen(false)}
                className="w-full py-4 bg-stone-900 text-white rounded-xl font-bold hover:bg-stone-800 transition-colors"
              >
                Great, thanks!
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CreatorMarketplace;
