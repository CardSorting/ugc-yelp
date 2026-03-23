import { useState, useEffect } from 'react';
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
  parseISO
} from 'date-fns';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Clock, User as UserIcon, DollarSign, X, CheckCircle2, AlertCircle, MessageSquare } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Booking, AdTemplate, User, Task } from '../types';
import { getUser } from '../firebaseService';
import MessageButton from './MessageButton';

interface CalendarViewProps {
  bookings: Booking[];
  templates: AdTemplate[];
  tasks: Task[];
  currentUserId: string;
}

export default function CalendarView({ bookings, templates, tasks, currentUserId }: CalendarViewProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [clientData, setClientData] = useState<User | null>(null);
  const [isLoadingClient, setIsLoadingClient] = useState(false);
  
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);
  
  const calendarDays = eachDayOfInterval({
    start: startDate,
    end: endDate,
  });

  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

  const getBookingsForDay = (day: Date) => {
    return bookings
      .filter(booking => isSameDay(parseISO(booking.scheduledDate), day))
      .sort((a, b) => parseISO(a.scheduledDate).getTime() - parseISO(b.scheduledDate).getTime());
  };

  const getTasksForDay = (day: Date) => {
    return tasks
      .filter(task => task.deadline && isSameDay(parseISO(task.deadline), day))
      .sort((a, b) => parseISO(a.deadline).getTime() - parseISO(b.deadline).getTime());
  };

  useEffect(() => {
    if (selectedBooking) {
      setIsLoadingClient(true);
      getUser(selectedBooking.clientId).then(data => {
        setClientData(data);
        setIsLoadingClient(false);
      });
    } else {
      setClientData(null);
    }
  }, [selectedBooking]);

  const selectedTemplate = selectedBooking ? templates.find(t => t.id === selectedBooking.templateId) : null;

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden">
      <div className="p-8 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
        <div>
          <h2 className="text-2xl font-bold text-white">{format(currentMonth, 'MMMM yyyy')}</h2>
          <p className="text-zinc-500 text-sm">Manage your upcoming content schedule</p>
        </div>
        <div className="flex items-center space-x-2">
          <button 
            onClick={prevMonth}
            className="p-2 hover:bg-zinc-800 rounded-xl text-zinc-400 hover:text-white transition-all border border-zinc-800"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button 
            onClick={() => setCurrentMonth(new Date())}
            className="px-4 py-2 hover:bg-zinc-800 rounded-xl text-xs font-bold text-zinc-400 hover:text-white transition-all border border-zinc-800 uppercase tracking-widest"
          >
            Today
          </button>
          <button 
            onClick={nextMonth}
            className="p-2 hover:bg-zinc-800 rounded-xl text-zinc-400 hover:text-white transition-all border border-zinc-800"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-8">
        <div className="grid grid-cols-7 mb-4">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} className="text-center text-[10px] font-mono uppercase tracking-widest text-zinc-500 font-bold">
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 border-t border-l border-zinc-800 rounded-2xl overflow-hidden">
          {calendarDays.map((day, i) => {
            const dayBookings = getBookingsForDay(day);
            const dayTasks = getTasksForDay(day);
            const isCurrentMonth = isSameMonth(day, monthStart);
            
            return (
              <div 
                key={i} 
                className={`min-h-[120px] p-2 border-r border-b border-zinc-800 transition-colors ${
                  !isCurrentMonth ? 'bg-zinc-950/50' : 'bg-zinc-900/20'
                } ${isToday(day) ? 'bg-emerald-500/5' : ''}`}
              >
                <div className="flex justify-between items-start mb-2">
                  <span className={`text-xs font-mono ${
                    !isCurrentMonth ? 'text-zinc-700' : 
                    isToday(day) ? 'text-emerald-500 font-bold' : 'text-zinc-500'
                  }`}>
                    {format(day, 'd')}
                  </span>
                  {dayTasks.length > 0 && (
                    <div className="flex -space-x-1">
                      {dayTasks.map((task, idx) => (
                        <div 
                          key={idx} 
                          title={`Deadline: ${task.title}`}
                          className={`w-2 h-2 rounded-full border border-zinc-900 ${
                            task.status === 'completed' ? 'bg-blue-500' :
                            task.status === 'cancelled' ? 'bg-zinc-500' :
                            'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.4)]'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>
                
                <div className="space-y-1.5">
                  {dayBookings.map((booking, idx) => {
                    const template = templates.find(t => t.id === booking.templateId);
                    const bookingTime = parseISO(booking.scheduledDate);
                    const hour = bookingTime.getHours();
                    // Calculate position percentage (assuming 8am to 8pm as main window, but let's just use 24h)
                    const positionPercent = (hour / 24) * 100;

                    return (
                      <button 
                        key={idx}
                        onClick={() => setSelectedBooking(booking)}
                        className={`w-full text-left p-2 rounded-xl text-[10px] leading-tight border shadow-sm transition-all hover:scale-[1.02] relative overflow-hidden group ${
                          booking.status === 'confirmed' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' :
                          booking.status === 'pending' ? 'bg-amber-500/10 border-amber-500/20 text-amber-500' :
                          booking.status === 'completed' ? 'bg-blue-500/10 border-blue-500/20 text-blue-500' :
                          'bg-zinc-800 border-zinc-700 text-zinc-400'
                        }`}
                      >
                        {/* Time Indicator Bar */}
                        <div 
                          className={`absolute left-0 top-0 bottom-0 w-1 opacity-40 ${
                            booking.status === 'confirmed' ? 'bg-emerald-500' :
                            booking.status === 'pending' ? 'bg-amber-500' :
                            booking.status === 'completed' ? 'bg-blue-500' :
                            'bg-zinc-500'
                          }`}
                        />
                        
                        <div className="flex items-center justify-between mb-1">
                          <div className="font-bold truncate max-w-[75%] group-hover:text-white transition-colors">
                            {template?.name || 'Booking'}
                          </div>
                          <div className="flex items-center space-x-1 font-mono opacity-60 text-[8px] bg-black/20 px-1 rounded">
                            <Clock className="w-2 h-2" />
                            <span>{format(bookingTime, 'HH:mm')}</span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between opacity-70">
                          <span>${booking.amount}</span>
                          <div className="w-12 h-1 bg-black/20 rounded-full overflow-hidden">
                            <div 
                              className={`h-full rounded-full ${
                                booking.status === 'confirmed' ? 'bg-emerald-500' :
                                booking.status === 'pending' ? 'bg-amber-500' :
                                booking.status === 'completed' ? 'bg-blue-500' :
                                'bg-zinc-500'
                              }`}
                              style={{ width: `${positionPercent}%` }}
                            />
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="p-8 bg-zinc-950/50 border-t border-zinc-800">
        <div className="flex flex-wrap gap-6">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
            <span className="text-xs text-zinc-500 uppercase tracking-wider font-mono">Confirmed</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-full bg-amber-500"></div>
            <span className="text-xs text-zinc-500 uppercase tracking-wider font-mono">Pending</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-full bg-blue-500"></div>
            <span className="text-xs text-zinc-500 uppercase tracking-wider font-mono">Completed</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-full bg-zinc-700"></div>
            <span className="text-xs text-zinc-500 uppercase tracking-wider font-mono">Other</span>
          </div>
          <div className="flex items-center space-x-2 border-l border-zinc-800 pl-6">
            <div className="w-2 h-2 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.4)]"></div>
            <span className="text-xs text-zinc-500 uppercase tracking-wider font-mono">Task Deadline</span>
          </div>
        </div>
      </div>

      {/* Booking Detail Modal */}
      <AnimatePresence>
        {selectedBooking && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-zinc-950 border border-zinc-800 w-full max-w-lg rounded-[32px] overflow-hidden shadow-2xl"
            >
              <div className="p-8 border-b border-zinc-800 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    selectedBooking.status === 'confirmed' ? 'bg-emerald-500/10 text-emerald-500' :
                    selectedBooking.status === 'pending' ? 'bg-amber-500/10 text-amber-500' :
                    selectedBooking.status === 'completed' ? 'bg-blue-500/10 text-blue-500' :
                    'bg-zinc-800 text-zinc-400'
                  }`}>
                    <CalendarIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">Booking Details</h3>
                    <p className="text-xs text-zinc-500 uppercase tracking-widest font-mono">ID: {selectedBooking.id?.slice(0, 8)}</p>
                  </div>
                </div>
                <button 
                  onClick={() => setSelectedBooking(null)}
                  className="p-2 hover:bg-zinc-900 rounded-xl text-zinc-500 hover:text-white transition-all"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-8 space-y-8">
                <div className="grid grid-cols-2 gap-8">
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Service</label>
                    <p className="text-white font-bold">{selectedTemplate?.name || 'Custom Booking'}</p>
                  </div>
                  <div className="space-y-1 text-right">
                    <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Amount</label>
                    <p className="text-emerald-500 font-bold text-xl">${selectedBooking.amount}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-8">
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Date</label>
                    <div className="flex items-center space-x-2 text-white">
                      <Clock className="w-4 h-4 text-zinc-500" />
                      <span className="font-medium">{format(parseISO(selectedBooking.scheduledDate), 'MMMM d, yyyy • HH:mm')}</span>
                    </div>
                  </div>
                  <div className="space-y-1 text-right">
                    <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Status</label>
                    <div className="flex items-center justify-end space-x-2">
                      {selectedBooking.status === 'confirmed' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      ) : selectedBooking.status === 'completed' ? (
                        <CheckCircle2 className="w-4 h-4 text-blue-500" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-amber-500" />
                      )}
                      <span className={`font-bold uppercase tracking-widest text-[10px] ${
                        selectedBooking.status === 'confirmed' ? 'text-emerald-500' : 
                        selectedBooking.status === 'completed' ? 'text-blue-500' :
                        'text-amber-500'
                      }`}>
                        {selectedBooking.status}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bg-zinc-900/50 p-6 rounded-2xl border border-zinc-800">
                  <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-4 block">Client Information</label>
                  {isLoadingClient ? (
                    <div className="flex items-center space-x-3 animate-pulse">
                      <div className="w-12 h-12 bg-zinc-800 rounded-xl" />
                      <div className="space-y-2">
                        <div className="w-32 h-4 bg-zinc-800 rounded" />
                        <div className="w-24 h-3 bg-zinc-800 rounded" />
                      </div>
                    </div>
                  ) : clientData ? (
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        {clientData.photoURL ? (
                          <img src={clientData.photoURL} alt={clientData.displayName} className="w-12 h-12 rounded-xl object-cover" referrerPolicy="no-referrer" />
                        ) : (
                          <div className="w-12 h-12 bg-zinc-800 rounded-xl flex items-center justify-center">
                            <UserIcon className="w-6 h-6 text-zinc-600" />
                          </div>
                        )}
                        <div>
                          <div className="text-white font-bold">{clientData.displayName}</div>
                          <div className="text-xs text-zinc-500">{clientData.email}</div>
                        </div>
                      </div>
                      <MessageButton 
                        recipientId={clientData.uid} 
                        currentUserId={currentUserId}
                        className="p-3 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl transition-all"
                      />
                    </div>
                  ) : (
                    <p className="text-zinc-500 text-sm italic">Client information unavailable</p>
                  )}
                </div>

                {selectedBooking.notes && (
                  <div className="space-y-2">
                    <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Notes</label>
                    <p className="text-sm text-zinc-400 bg-zinc-900/30 p-4 rounded-xl border border-zinc-800/50 italic">
                      "{selectedBooking.notes}"
                    </p>
                  </div>
                )}
              </div>

              <div className="p-8 bg-zinc-900/30 border-t border-zinc-800 flex justify-end">
                <button 
                  onClick={() => setSelectedBooking(null)}
                  className="px-8 py-3 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl font-bold transition-all"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
