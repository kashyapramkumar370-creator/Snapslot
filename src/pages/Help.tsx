import React, { useState } from 'react';
import { 
  HelpCircle, MessageSquare, Phone, Mail, 
  Send, CheckCircle2, Clock, AlertCircle 
} from 'lucide-react';
import { useAppStore } from '@/services/store';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export const Help: React.FC = () => {
  const { supportTickets, currentUser } = useAppStore();
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<'booking' | 'payment' | 'cancellation' | 'checkin' | 'other'>('booking');
  const [message, setMessage] = useState('');
  const [ticketCreated, setTicketCreated] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject || !message) return;

    // Simulate ticket creation
    setTicketCreated(true);
    setSubject('');
    setMessage('');
    setTimeout(() => setTicketCreated(false), 5000);
  };

  return (
    <div className="min-h-screen bg-[#080C14] text-slate-100 py-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="inline-flex p-3 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 mb-3">
            <HelpCircle className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Help & Customer Support</h1>
          <p className="text-xs text-slate-400">
            Have questions about an hourly reservation, cancellation tier, or front desk check-in? We're here 24/7.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Left Column: Quick Contact Cards */}
          <div className="space-y-4">
            <div className="bg-[#0E1424] border border-[#1E293B] rounded-2xl p-5">
              <Phone className="w-5 h-5 text-emerald-400 mb-2" />
              <h3 className="text-sm font-bold text-white mb-1">Lucknow Support Desk</h3>
              <p className="text-xs text-slate-400 mb-2">For urgent arrival or PIN check-in issues</p>
              <a href="tel:+919876543210" className="text-xs font-semibold text-blue-400 hover:underline">
                +91 98765 43210
              </a>
            </div>

            <div className="bg-[#0E1424] border border-[#1E293B] rounded-2xl p-5">
              <Mail className="w-5 h-5 text-cyan-400 mb-2" />
              <h3 className="text-sm font-bold text-white mb-1">Email Inquiries</h3>
              <p className="text-xs text-slate-400 mb-2">Refund status & general questions</p>
              <a href="mailto:support@snapslot.com" className="text-xs font-semibold text-blue-400 hover:underline">
                support@snapslot.com
              </a>
            </div>

            <div className="bg-[#0E1424] border border-[#1E293B] rounded-2xl p-5">
              <Clock className="w-5 h-5 text-amber-400 mb-2" />
              <h3 className="text-sm font-bold text-white mb-1">Operating Hours</h3>
              <p className="text-xs text-slate-400">
                24 hours, 7 days a week. Instant escalation for exam candidates and transit arrivals.
              </p>
            </div>
          </div>

          {/* Right Column: Submit Support Ticket */}
          <div className="md:col-span-2">
            <div className="bg-[#0E1424] border border-[#1E293B] rounded-2xl p-6 sm:p-8">
              <h2 className="text-lg font-bold text-white mb-1">Submit a Support Ticket</h2>
              <p className="text-xs text-slate-400 mb-6">
                Our support team typically responds within 15 minutes.
              </p>

              {ticketCreated && (
                <div className="mb-6 p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-300 text-xs flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <div>
                    <p className="font-semibold text-white">Ticket Submitted Successfully</p>
                    <p>Reference: #TCK-{Math.floor(1000 + Math.random() * 9000)}. We have notified the on-duty support lead.</p>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">
                    Issue Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full bg-[#131B2E] border border-[#1E293B] rounded-lg px-3 py-2 text-xs text-white"
                  >
                    <option value="booking">Booking or Slot Modification</option>
                    <option value="payment">Payment Verification / Receipt</option>
                    <option value="cancellation">Cancellation & Refund Status</option>
                    <option value="checkin">Front Desk Check-in / PIN</option>
                    <option value="other">General Feedback / Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">Subject</label>
                  <Input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Brief description of the problem"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">Message Details</label>
                  <textarea
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Provide details including your booking code if applicable..."
                    className="w-full bg-[#0E1424] border border-[#1E293B] rounded-lg px-3.5 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>

                <Button type="submit" variant="primary">
                  <Send className="w-4 h-4" />
                  Submit Ticket
                </Button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
