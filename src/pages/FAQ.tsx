import React from 'react';
import { HelpCircle } from 'lucide-react';

export const FAQ: React.FC = () => {
  const faqs = [
    {
      q: 'How does hourly booking work on SnapSlot?',
      a: 'Choose your desired location, check-in date, check-in time, and duration (2, 4, 6, or 12 hours). We check real-time room availability, lock an inventory hold for 10 minutes, and confirm your room upon payment.'
    },
    {
      q: 'Is there a minimum or maximum booking duration?',
      a: 'We currently support 4 optimized hourly intervals: 2 Hours (quick refresh), 4 Hours (study/exam focus), 6 Hours (transit rest), and 12 Hours (half-day stay).'
    },
    {
      q: 'What are the required check-in documents?',
      a: 'Every adult guest must present a physical or digital Government-issued photo ID (Aadhaar, Passport, Driving License, or Voter ID). Local law prohibits check-in without valid ID.'
    },
    {
      q: 'Can couples book hourly rooms?',
      a: 'Yes, couples with valid Government-issued IDs are welcome at all partner hotels marked with couple-friendly policies.'
    },
    {
      q: 'What is the refund policy if my plans change?',
      a: 'More than 24 hours before your slot check-in: 100% full refund. 24 to 6 hours prior: 50% refund. 3 to 6 hours: 40% refund + 10% wallet coins. Inside final 3 hours: 25% credited to SnapSlot Wallet Coins (valid 6 months).'
    },
    {
      q: 'How does the hotel front desk verify my reservation?',
      a: 'Upon booking confirmation, you receive a dynamic single-use QR code and a 6-digit PIN. Show either to the hotel staff member, who scans and verifies it on the SnapSlot Staff Terminal.'
    }
  ];

  return (
    <div className="min-h-screen bg-[#080C14] text-slate-100 py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12">
          <HelpCircle className="w-8 h-8 text-blue-400 mx-auto mb-2" />
          <h1 className="text-3xl font-bold text-white mb-2">Frequently Asked Questions</h1>
          <p className="text-xs text-slate-400">Everything you need to know about hourly reservations.</p>
        </div>

        <div className="space-y-4">
          {faqs.map((faq, i) => (
            <div key={i} className="p-6 bg-[#0E1424] border border-[#1E293B] rounded-2xl">
              <h3 className="text-sm font-bold text-white mb-2">{faq.q}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{faq.a}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
