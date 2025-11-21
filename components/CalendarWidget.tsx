
import React, { useState, useEffect, useMemo } from 'react';
import { CalendarEvent } from '../types';
import { Calendar, Clock, Plus, Users, Briefcase, AlignLeft, Send, Mail } from 'lucide-react';

export const CalendarWidget: React.FC = () => {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  
  // Form State
  const [role, setRole] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [description, setDescription] = useState('');
  const [attendees, setAttendees] = useState('balajiselvaraj12@gmail.com'); // Default

  useEffect(() => {
    // Load mock events initially
    const mockEvents: CalendarEvent[] = [
      { id: '1', title: 'Team Standup', start: new Date().toISOString(), end: new Date().toISOString(), attendees: ['alex@nexora.com'] },
      { id: '2', title: 'Client Review', start: new Date(Date.now() + 86400000).toISOString(), end: new Date().toISOString(), attendees: ['client@corp.com'] }
    ];
    setEvents(mockEvents);
  }, []);

  // Generate Time Slots (09:00 to 18:00, 30 min intervals)
  const availableTimeSlots = useMemo(() => {
    const slots = [];
    const startHour = 9;
    const endHour = 18;
    
    for (let h = startHour; h < endHour; h++) {
      slots.push(`${h.toString().padStart(2, '0')}:00`);
      slots.push(`${h.toString().padStart(2, '0')}:30`);
    }
    
    // Filter based on selected date
    if (!date) return slots;

    const selectedDate = new Date(date);
    const today = new Date();
    const isToday = selectedDate.toDateString() === today.toDateString();

    if (isToday) {
      const currentHour = today.getHours();
      const currentMinute = today.getMinutes();
      
      return slots.filter(slot => {
        const [slotHour, slotMinute] = slot.split(':').map(Number);
        if (slotHour > currentHour) return true;
        if (slotHour === currentHour && slotMinute > currentMinute) return true;
        return false;
      });
    }

    return slots;
  }, [date]);

  const handleSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    
    const newEventData = {
      role,
      date,
      time,
      description,
      attendees
    };

    // --- EMAIL SENDING LOGIC ---
    // Since we are client-side only, we use 'mailto' to open the user's email client.
    // This guarantees the email is composed and addressed correctly.
    const subject = encodeURIComponent(`Meeting Request: ${role} on ${date}`);
    const body = encodeURIComponent(
`Hi,

I would like to schedule a meeting.

Details:
- Role: ${role}
- Date: ${date}
- Time: ${time}
- Description: ${description}

Sent via Nexora Workspace`
    );

    // Trigger Email Client
    window.location.href = `mailto:balajiselvaraj12@gmail.com?subject=${subject}&body=${body}`;

    // Add to local list for UI feedback
    const event: CalendarEvent = {
      id: Date.now().toString(),
      title: `Interview: ${role}`,
      start: `${date}T${time}`,
      end: `${date}T${time}`,
      attendees: [attendees],
      description: description
    };
    setEvents([...events, event]);
    
    alert(`Opening your email client to send request to: balajiselvaraj12@gmail.com`);
    
    // Reset Form
    setShowAddForm(false);
    setRole('');
    setDate('');
    setTime('');
    setDescription('');
  };

  return (
    <div className="h-full p-8 overflow-y-auto bg-white dark:bg-slate-950 transition-colors duration-300">
       <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-3">
              <Calendar className="h-8 w-8 text-blue-600" />
              Google Calendar
            </h2>
            <p className="text-slate-500 dark:text-slate-400 mt-1">Manage your schedule and meetings</p>
          </div>
          <button 
            onClick={() => setShowAddForm(!showAddForm)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition shadow-md"
          >
            <Plus className="h-4 w-4" /> Schedule Meeting
          </button>
       </div>

       <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Widget List */}
          <div className="lg:col-span-2 space-y-4">
             <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-300 mb-4">Upcoming Events</h3>
             {events.length === 0 && <p className="text-slate-500">No upcoming events.</p>}
             {events.map(evt => (
               <div key={evt.id} className="bg-white dark:bg-slate-900 p-5 rounded-xl border-l-4 border-blue-500 shadow-sm border-t border-r border-b border-slate-100 dark:border-slate-800 flex justify-between items-center hover:shadow-md transition">
                  <div>
                    <h4 className="text-slate-800 dark:text-white font-bold text-lg">{evt.title}</h4>
                    <div className="flex gap-4 mt-2 text-sm text-slate-500 dark:text-slate-400">
                       <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {new Date(evt.start).toLocaleDateString()} {evt.start.includes('T') ? evt.start.split('T')[1].substring(0,5) : ''}</span>
                       <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {evt.attendees.length} attendees</span>
                    </div>
                    {evt.description && <p className="mt-2 text-xs text-slate-400">{evt.description}</p>}
                  </div>
                  <button className="text-slate-400 hover:text-blue-600 dark:hover:text-white font-medium text-sm">Details</button>
               </div>
             ))}
          </div>

          {/* Scheduling Form */}
          <div className="bg-slate-50 dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-700 h-fit shadow-sm">
             {showAddForm ? (
               <form onSubmit={handleSchedule} className="space-y-4">
                 <h3 className="text-slate-800 dark:text-white font-bold border-b border-slate-200 dark:border-slate-700 pb-2">Schedule a Meeting</h3>
                 
                 <div>
                    <label className="block text-xs text-slate-500 uppercase mb-1 font-semibold flex items-center gap-1"><Briefcase className="h-3 w-3"/> Role</label>
                    <input 
                      type="text" 
                      required 
                      placeholder="e.g. SDE, Data Analyst"
                      className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded p-2 text-slate-800 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                      value={role} 
                      onChange={e => setRole(e.target.value)} 
                    />
                 </div>

                 <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs text-slate-500 uppercase mb-1 font-semibold flex items-center gap-1"><Calendar className="h-3 w-3"/> Date</label>
                      <input 
                        type="date" 
                        required 
                        min={new Date().toISOString().split('T')[0]}
                        className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded p-2 text-slate-800 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                        value={date} 
                        onChange={e => {
                          setDate(e.target.value);
                          setTime(''); // Reset time when date changes
                        }} 
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-500 uppercase mb-1 font-semibold flex items-center gap-1"><Clock className="h-3 w-3"/> Time</label>
                      <select 
                        required 
                        className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded p-2 text-slate-800 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                        value={time} 
                        onChange={e => setTime(e.target.value)}
                        disabled={!date}
                      >
                        <option value="">Select</option>
                        {availableTimeSlots.length > 0 ? (
                          availableTimeSlots.map(slot => (
                            <option key={slot} value={slot}>{slot}</option>
                          ))
                        ) : (
                          <option disabled>No slots available today</option>
                        )}
                      </select>
                    </div>
                 </div>

                 <div>
                    <label className="block text-xs text-slate-500 uppercase mb-1 font-semibold flex items-center gap-1"><AlignLeft className="h-3 w-3"/> Description (Optional)</label>
                    <textarea 
                      className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded p-2 text-slate-800 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none resize-none h-20"
                      placeholder="Meeting agenda or notes..."
                      value={description} 
                      onChange={e => setDescription(e.target.value)} 
                    />
                 </div>

                 <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded font-medium shadow-md transition flex items-center justify-center gap-2">
                   <Mail className="h-4 w-4" /> Schedule & Open Email
                 </button>
               </form>
             ) : (
               <div className="text-center py-8">
                 <div className="bg-green-100 dark:bg-green-500/10 text-green-600 dark:text-green-500 p-3 rounded-full w-fit mx-auto mb-4">
                   <Clock className="h-8 w-8" />
                 </div>
                 <h3 className="text-slate-800 dark:text-white font-bold text-lg">Calendar Connected</h3>
                 <p className="text-slate-500 dark:text-slate-400 text-sm mt-2">Your primary Google Calendar is synced.</p>
                 <p className="text-xs text-slate-400 mt-4">Schedule a meeting to instantly notify the team.</p>
               </div>
             )}
          </div>
       </div>
    </div>
  );
};
