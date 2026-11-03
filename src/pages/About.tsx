import React from 'react';
import { Building2, Users, Clock } from 'lucide-react';

export const About: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-12">
        <div className="text-center max-w-2xl mx-auto">
          <span className="text-xs font-bold uppercase tracking-widest text-blue-600">Our Mission</span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-1 mb-4">
            Transforming Short-Stay Hospitality in India
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed font-medium">
            SnapSlot was created to solve a universal travel inefficiency: paying for 24 hours of accommodation when you only need a quiet bed, shower, and desk for a few hours.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 text-center shadow-sm">
            <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-base mb-1">For Students & Candidates</h3>
            <p className="text-xs text-slate-600 font-medium">
              Exam candidates appearing for JEE, NEET, and UPSC in Lucknow need quiet revision zones and sound sleep before tests.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-3xl p-6 text-center shadow-sm">
            <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Clock className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-base mb-1">For Transit Travellers</h3>
            <p className="text-xs text-slate-600 font-medium">
              Passengers waiting between Shatabdi express trains at Charbagh can nap, shower, and refresh on an hourly tariff.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-3xl p-6 text-center shadow-sm">
            <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Building2 className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-base mb-1">For Hotel Partners</h3>
            <p className="text-xs text-slate-600 font-medium">
              Hotels monetize vacant daytime hours (10:00 AM – 6:00 PM) to generate predictable, clean incremental revenue.
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-3xl p-8 space-y-4 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">Why Lucknow First?</h2>
          <p className="text-xs text-slate-600 leading-relaxed font-medium">
            Lucknow is the administrative and educational nerve centre of Uttar Pradesh. With hundreds of thousands of aspirants travelling to centres across Hazratganj, Aliganj, and Gomti Nagar annually, high-quality, verified hourly inventory has been an acute unmet necessity.
          </p>
        </div>
      </div>
    </div>
  );
};
