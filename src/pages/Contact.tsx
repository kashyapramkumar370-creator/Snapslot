import React from 'react';
import { Mail, Phone, MapPin, Send } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export const Contact: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#080C14] text-slate-100 py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12">
          <span className="text-xs font-bold uppercase tracking-widest text-blue-400">Get In Touch</span>
          <h1 className="text-3xl font-bold text-white mt-1 mb-2">Contact SnapSlot</h1>
          <p className="text-xs text-slate-400">We're based in Lucknow, Uttar Pradesh, and available around the clock.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-4">
            <div className="bg-[#0E1424] border border-[#1E293B] rounded-2xl p-5">
              <MapPin className="w-5 h-5 text-blue-400 mb-2" />
              <h4 className="text-xs font-bold text-white">Lucknow Office</h4>
              <p className="text-xs text-slate-400 mt-1">Hazratganj Commercial Complex, MG Marg, Lucknow, UP - 226001</p>
            </div>
            <div className="bg-[#0E1424] border border-[#1E293B] rounded-2xl p-5">
              <Phone className="w-5 h-5 text-emerald-400 mb-2" />
              <h4 className="text-xs font-bold text-white">Phone</h4>
              <p className="text-xs text-slate-400 mt-1">+91 98765 43210</p>
            </div>
            <div className="bg-[#0E1424] border border-[#1E293B] rounded-2xl p-5">
              <Mail className="w-5 h-5 text-cyan-400 mb-2" />
              <h4 className="text-xs font-bold text-white">Email</h4>
              <p className="text-xs text-slate-400 mt-1">contact@snapslot.com</p>
            </div>
          </div>

          <div className="md:col-span-2 bg-[#0E1424] border border-[#1E293B] rounded-2xl p-6 sm:p-8 space-y-4">
            <h3 className="text-base font-bold text-white mb-2">Send Us a Direct Note</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input placeholder="Your Name" />
              <Input placeholder="Your Phone" />
            </div>
            <Input type="email" placeholder="Your Email" />
            <textarea
              rows={4}
              placeholder="How can our hospitality team assist you?"
              className="w-full bg-[#0E1424] border border-[#1E293B] rounded-lg px-3.5 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
            <Button variant="primary" onClick={() => alert('Message received! Our team will reach back shortly.')}>
              <Send className="w-4 h-4" />
              Send Message
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
