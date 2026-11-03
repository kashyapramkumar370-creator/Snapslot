import React, { useState } from 'react';
import { Check, X, Crown, Gift, Star, ArrowRight, Sparkles, Shield, ChevronRight } from 'lucide-react';

export const Membership: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'membership' | 'freeStays'>('membership');
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);

  const plans = [
    {
      name: 'Elite',
      price: 'Free',
      originalPrice: null,
      period: '',
      badge: null,
      icon: <Shield className="w-7 h-7 text-slate-700" />,
      color: 'border-slate-200',
      ctaColor: 'bg-slate-900 hover:bg-black',
      ctaText: 'Choose Elite',
      features: [
        'Cancellation as per hotel policy',
        'Standard Customer Support',
        '0 credit points per booking',
      ],
    },
    {
      name: 'Premium',
      price: '₹699',
      originalPrice: '₹1999',
      period: '/year (incl. GST)',
      badge: 'Most Popular',
      icon: <Star className="w-7 h-7 text-blue-600" />,
      color: 'border-blue-500 shadow-md',
      ctaColor: 'bg-blue-600 hover:bg-blue-700',
      ctaText: 'Choose Premium',
      features: [
        'Priority Customer Support',
        '5% off first 10 bookings (up to ₹80)',
        'Free cancellation 12h before check-in',
        'Free credit points on every booking',
        'Surprise offers & exclusive flash deals',
      ],
    },
    {
      name: 'True Believer',
      price: '₹1499',
      originalPrice: '₹3899',
      period: '/year (incl. GST)',
      badge: 'VIP Status',
      icon: <Crown className="w-7 h-7 text-amber-500" />,
      color: 'border-amber-400 shadow-lg',
      ctaColor: 'bg-slate-900 hover:bg-black',
      ctaText: 'Choose True Believer',
      features: [
        'Dedicated Account Manager Support',
        '8% off first 10 bookings (up to ₹125)',
        'Free booking cancellation (T&C apply)',
        'Welcome physical gift & loyalty coin boost',
        'Never-expiring credit reward points',
        'Special discounts across partner dining & stays',
      ],
    },
  ];

  const comparisonData = [
    {
      feature: 'Credit Points (per ₹200 spent)',
      values: ['0', 'App: 2 / Web: 1', 'App: 4 / Web: 2', 'App: 8 / Web: 4', 'App: 12 / Web: 6'],
    },
    {
      feature: 'Value of 1 Credit Point',
      values: ['NA', '₹0.25', '₹0.25', '₹0.25', '₹0.25'],
    },
    {
      feature: 'Expiry of Credit Points',
      values: ['NA', '3 Months', '6 Months', '9 Months', 'Never'],
    },
    {
      feature: 'Off on first 10 bookings',
      values: ['cross', 'cross', 'cross', '5% Upto ₹80', '8% Upto ₹125'],
    },
    {
      feature: 'Free Cancellation',
      values: ['As per hotel policy', 'As per hotel policy', 'As per hotel policy', '12hr before check-in', 'check'],
    },
    {
      feature: 'Surprise Offer',
      values: ['cross', 'cross', 'cross', 'check', 'check'],
    },
    {
      feature: 'Welcome Gift',
      values: ['cross', 'cross', 'cross', 'cross', 'check'],
    },
    {
      feature: 'Free Credit Points',
      values: ['cross', 'cross', 'cross', 'check', 'check'],
    },
    {
      feature: 'Special off on Bookings',
      values: ['cross', 'cross', 'cross', 'check', 'check'],
    },
    {
      feature: 'Standard Customer Support',
      values: ['check', 'check', 'check', 'check', 'check'],
    },
    {
      feature: 'Dedicated / Premium Support',
      values: ['cross', 'cross', 'cross', 'check', 'check'],
    },
  ];

  const tierColumns = ['Registered User', 'Insider', 'Elite', 'Premium', 'True Believer'];

  const tiers = [
    {
      letter: 'U',
      name: 'Registered User',
      color: 'bg-slate-100 text-slate-800',
      borderColor: 'border-slate-300',
      benefits: 'Basic access to hourly bookings',
      transition: '3 short stays in 3 consecutive months',
    },
    {
      letter: 'I',
      name: 'Insider',
      color: 'bg-blue-100 text-blue-800',
      borderColor: 'border-blue-400',
      benefits: 'Earn 2x coins via mobile app',
      transition: '20 short stays in 6 consecutive months',
    },
    {
      letter: 'E',
      name: 'Elite',
      color: 'bg-emerald-100 text-emerald-800',
      borderColor: 'border-emerald-400',
      benefits: 'Earn 4x coins + 6-month validity',
      transition: '30 short stays in 6 consecutive months',
    },
    {
      letter: 'P',
      name: 'Premium',
      color: 'bg-indigo-600 text-white',
      borderColor: 'border-indigo-600',
      benefits: '5% off + 12h free cancellation',
      transition: '40 short stays in 6 consecutive months',
    },
    {
      letter: 'T',
      name: 'True Believer',
      color: 'bg-slate-900 text-white',
      borderColor: 'border-amber-400',
      benefits: 'All perks, 8% off & never-expiring coins',
      transition: null,
    },
  ];

  const renderCellValue = (value: string) => {
    if (value === 'check') {
      return <Check className="w-5 h-5 text-emerald-600 mx-auto" />;
    }
    if (value === 'cross') {
      return <X className="w-4 h-4 text-slate-300 mx-auto" />;
    }
    return <span className="text-xs font-semibold text-slate-800">{value}</span>;
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Modal */}
      {selectedPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl shadow-2xl p-8 max-w-md w-full text-center border border-slate-200 animate-in">
            <div className="text-5xl mb-4">🎉</div>
            <h3 className="font-serif text-2xl text-slate-900 mb-2">
              You've selected {selectedPlan}!
            </h3>
            <p className="text-slate-600 mb-6 text-sm">
              Your membership privileges and bonus wallet coins are now unlocked on your profile.
            </p>
            <button
              onClick={() => setSelectedPlan(null)}
              className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs transition-colors shadow-sm"
            >
              Continue to Stays
            </button>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <section className="pt-12 pb-10 px-4 bg-gradient-to-b from-slate-50 to-white border-b border-slate-100">
        <div className="max-w-5xl mx-auto text-center">
          {/* Toggle Pill */}
          <div className="inline-flex items-center bg-slate-100 p-1.5 rounded-full shadow-inner mb-8 border border-slate-200">
            <button
              onClick={() => setActiveTab('membership')}
              className={`px-6 py-2.5 rounded-full text-xs font-bold transition-all duration-300 ${
                activeTab === 'membership'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Membership
            </button>
            <button
              onClick={() => setActiveTab('freeStays')}
              className={`px-6 py-2.5 rounded-full text-xs font-bold transition-all duration-300 ${
                activeTab === 'freeStays'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Free Stays
            </button>
          </div>

          <h1 className="font-serif text-3xl md:text-5xl text-slate-900 mb-4 leading-tight font-black">
            Choose the plan that's right for you
            <br />
            <span className="text-blue-600">& Save More on Hourly Stays.</span>
          </h1>
          <p className="text-slate-600 text-sm md:text-base max-w-2xl mx-auto leading-relaxed">
            Our 3-Way Subscription program is designed to reward you on every hour you book.
            Get instant booking discounts, guaranteed free cancellation, and bonus credit coin points from Day 1.
          </p>
        </div>
      </section>

      {/* Membership Tab Content */}
      {activeTab === 'membership' ? (
        <>
          {/* Plan Cards */}
          <section className="px-4 py-14">
            <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
              {plans.map((plan) => (
                <div
                  key={plan.name}
                  className={`relative bg-white rounded-3xl border-2 ${plan.color} p-6 lg:p-8 flex flex-col justify-between transition-all duration-300 hover:shadow-xl`}
                >
                  {plan.badge && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                      <span className="inline-flex items-center gap-1.5 bg-blue-600 text-white text-[11px] font-bold px-4 py-1.5 rounded-full shadow-sm">
                        <Sparkles className="w-3.5 h-3.5" />
                        {plan.badge}
                      </span>
                    </div>
                  )}

                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">{plan.icon}</div>
                      <div>
                        <h3 className="font-serif text-2xl text-slate-900 font-bold">{plan.name}</h3>
                        <p className="text-xs text-slate-500">Subscription Tier</p>
                      </div>
                    </div>

                    <div className="mb-6 pb-6 border-b border-slate-100">
                      <div className="flex items-baseline gap-2">
                        {plan.originalPrice && (
                          <span className="text-sm line-through text-slate-400">{plan.originalPrice}</span>
                        )}
                        <span className="text-3xl lg:text-4xl font-extrabold text-slate-900 font-serif">
                          {plan.price}
                        </span>
                        {plan.period && (
                          <span className="text-xs text-slate-500 font-medium">{plan.period}</span>
                        )}
                      </div>
                    </div>

                    <ul className="space-y-3 mb-8">
                      {plan.features.map((feature, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-600">
                          <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    onClick={() => setSelectedPlan(plan.name)}
                    className={`w-full py-3.5 px-4 rounded-xl text-white text-xs font-bold transition-all shadow-sm ${plan.ctaColor}`}
                  >
                    {plan.ctaText}
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Comparison Table */}
          <section className="px-4 py-14 bg-slate-50 border-y border-slate-100">
            <div className="max-w-6xl mx-auto">
              <div className="text-center mb-10">
                <h2 className="font-serif text-2xl md:text-3xl text-slate-900 font-bold mb-2">
                  Compare Our Plans
                </h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  Full feature breakdown across all membership tiers
                </p>
              </div>

              <div className="overflow-x-auto bg-white rounded-2xl border border-slate-200 shadow-sm">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80">
                      <th className="p-4 text-xs font-bold text-slate-700 uppercase tracking-wider min-w-[200px]">
                        Benefit / Feature
                      </th>
                      {tierColumns.map((col) => (
                        <th
                          key={col}
                          className="p-4 text-xs font-bold text-slate-800 text-center uppercase tracking-wider min-w-[130px]"
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {comparisonData.map((row, idx) => (
                      <tr
                        key={row.feature}
                        className={`border-b border-slate-100 hover:bg-slate-50/60 transition-colors ${
                          idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/30'
                        }`}
                      >
                        <td className="p-4 text-xs font-bold text-slate-800">{row.feature}</td>
                        {row.values.map((val, vIdx) => (
                          <td key={vIdx} className="p-4 text-center">
                            {renderCellValue(val)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* Tier Progression Flow */}
          <section className="px-4 py-16">
            <div className="max-w-6xl mx-auto">
              <div className="text-center mb-12">
                <h2 className="font-serif text-2xl md:text-3xl text-slate-900 font-bold mb-2">
                  Tier Progression Roadmap
                </h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  Progress through tiers by booking more hourly stays — unlock bigger rewards at every step
                </p>
              </div>

              {/* Desktop Roadmap */}
              <div className="hidden lg:block">
                <div className="flex items-start justify-between relative">
                  {tiers.map((tier, idx) => (
                    <React.Fragment key={tier.letter}>
                      <div className="flex flex-col items-center text-center w-40">
                        <div
                          className={`w-16 h-16 rounded-full ${tier.color} flex items-center justify-center text-2xl font-serif font-bold shadow-md border-4 border-white ring-2 ${tier.borderColor} mb-3 z-10`}
                        >
                          {tier.letter}
                        </div>
                        <h4 className="font-serif text-sm text-slate-900 font-bold mb-1">
                          {tier.name}
                        </h4>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          {tier.benefits}
                        </p>
                      </div>

                      {idx < tiers.length - 1 && (
                        <div className="flex-1 flex flex-col items-center justify-start pt-6 px-1">
                          <div className="flex items-center w-full mb-2">
                            <div className="h-0.5 bg-gradient-to-r from-blue-300 to-indigo-500 flex-1" />
                            <ChevronRight className="w-5 h-5 text-indigo-600 -ml-1" />
                          </div>
                          <p className="text-[10px] text-slate-500 text-center leading-tight max-w-[140px]">
                            {tier.transition}
                          </p>
                        </div>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              {/* Mobile Roadmap */}
              <div className="lg:hidden space-y-4">
                {tiers.map((tier, idx) => (
                  <div key={tier.letter} className="flex items-start gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                    <div
                      className={`w-12 h-12 rounded-full ${tier.color} flex items-center justify-center text-lg font-serif font-bold shadow-md border-2 border-white ring-2 ${tier.borderColor} shrink-0`}
                    >
                      {tier.letter}
                    </div>
                    <div>
                      <h4 className="font-serif text-sm text-slate-900 font-bold">{tier.name}</h4>
                      <p className="text-xs text-slate-600">{tier.benefits}</p>
                      {tier.transition && (
                        <p className="text-[10px] text-blue-600 font-bold mt-1">Requirement: {tier.transition}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </>
      ) : (
        /* Free Stays Tab */
        <section className="px-4 py-20">
          <div className="max-w-2xl mx-auto text-center bg-slate-50 rounded-3xl p-10 border border-slate-200">
            <Gift className="w-16 h-16 text-blue-600 mx-auto mb-4" />
            <h2 className="font-serif text-2xl text-slate-900 font-bold mb-2">Free Stays Program</h2>
            <p className="text-slate-600 text-sm mb-6 leading-relaxed">
              Earn free stays by accumulating reward coins on your hourly stays. The more you book, the more free hours you unlock!
            </p>
            <div className="inline-flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-full px-5 py-2 text-xs text-blue-700 font-bold">
              <Sparkles className="w-4 h-4" />
              <span>Program Active — Book 5 stays to claim your first free 3-hour stay!</span>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
