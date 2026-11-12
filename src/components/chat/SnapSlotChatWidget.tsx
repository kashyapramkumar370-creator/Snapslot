import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, Bot, Sparkles, User, RefreshCw, ChevronDown } from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  time: string;
}

const QUICK_QUESTIONS = [
  'How does hourly booking work?',
  'Tell me about PG & Co-Living',
  'How do I check in with SecurePass QR?',
  'What are the cancellation and refund rules?',
  'Can I pay at the hotel?'
];

export const SnapSlotChatWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-welcome',
      sender: 'ai',
      text: 'Namaste! 👋 I am SNAPSlot AI. You can ask me anything about our hourly micro-stays (2h, 4h, 6h, 12h, 24h), PG & Co-Living rooms, quiet study pods, SecurePass QR check-in, or transparent pricing. How can I assist you today?',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  // Client-side fallback knowledge base with strict domain guardrails
  const getKnowledgeResponse = (query: string): string => {
    const q = query.toLowerCase();

    // 1. Strict domain boundary: detect non-SNAPSlot queries
    const outOfDomainKeywords = [
      'python', 'javascript', 'react code', 'write a code', 'html code', 'function',
      'weather today', 'recipe', 'biryani', 'politics', 'election', 'modi', 'bjp',
      'congress', 'who is', 'president', 'capital of', 'movie', 'song', 'cricket score',
      'ipl', 'math', 'solve', 'essay', 'poem', 'joke'
    ];

    if (outOfDomainKeywords.some(keyword => q.includes(keyword))) {
      return 'I am SNAPSlot AI, specialized exclusively in assisting you with SNAPSlot services — including hourly micro-stays (2h to 24h slots), PG & co-living accommodations, study pods, gaming lounges, pricing, and SecurePass QR check-ins. How can I assist your stay or reservation today?';
    }

    // 2. Comprehensive SNAPSlot domain responses
    if (q.includes('hour') || q.includes('slot') || q.includes('time') || q.includes('duration') || q.includes('micro') || q.includes('kaise') || q.includes('kaam')) {
      return '🏨 **SNAPSlot Hourly Micro-Stays:**\n\n' +
        'SNAPSlot lets you book verified hotel rooms for only the hours you need:\n' +
        '• **2 Hours:** Quick freshen up, shower, flight or train layover rest.\n' +
        '• **4 Hours:** Daytime rest, interview prep, private meetings.\n' +
        '• **6 Hours:** Extended transit layover, quiet business workspace.\n' +
        '• **12 Hours:** Overnight or daytime half-day stay.\n' +
        '• **24 Hours:** Full flexible single-day stay.\n\n' +
        '💰 **Tariffs:** Starting from just ₹299/hr with automatic daytime discounts up to 30%. You never pay for an unwanted 24-hour day!';
    }

    if (q.includes('pg') || q.includes('co-living') || q.includes('coliving') || q.includes('hostel') || q.includes('flat') || q.includes('room rent')) {
      return '🏠 **SNAPSlot PG & Co-Living Spaces:**\n\n' +
        'Premium student and professional accommodations across Lucknow (Gomti Nagar, Aliganj, Hazratganj, Indira Nagar):\n' +
        '• **Zero Brokerage:** Direct transparent bookings.\n' +
        '• **All-Inclusive Amenities:** High-speed Wi-Fi (100+ Mbps), personal study desk, 3 home-style meals daily (breakfast, lunch, dinner).\n' +
        '• **Safety & Comfort:** 24/7 CCTV, biometric entry, daily housekeeping, and laundry services.';
    }

    if (q.includes('qr') || q.includes('securepass') || q.includes('checkin') || q.includes('check-in') || q.includes('pass') || q.includes('entry')) {
      return '⚡ **SecurePass™ Contactless Express Check-In:**\n\n' +
        '1. Once your reservation is confirmed, a cryptographically signed SecurePass QR code and 6-digit PIN are generated instantly under **My Bookings**.\n' +
        '2. At the hotel reception, simply show the QR code or provide your 6-digit PIN.\n' +
        '3. Reception scans it in 10 seconds — zero paper forms, zero queue, instant room key issuance!';
    }

    if (q.includes('cancel') || q.includes('refund') || q.includes('paisa') || q.includes('wapas') || q.includes('policy')) {
      return '🛡️ **SNAPSlot Cancellation & 100% Refund Policy:**\n\n' +
        '• **100% Full Refund:** Cancel up to 2 hours prior to your scheduled check-in slot for an instant 100% refund.\n' +
        '• **Within 2 Hours:** Only a 1-hour nominal retention fee is deducted; the remaining amount is refunded immediately.\n' +
        '• Refunds are processed back to your original payment method automatically within 5-7 business days.';
    }

    if (q.includes('pay') || q.includes('payment') || q.includes('cash') || q.includes('upi') || q.includes('phonepe') || q.includes('card')) {
      return '💳 **Flexible & Transparent Payment Options:**\n\n' +
        '1. **PhonePe Instant UPI QR:** Pay instantly via any UPI app (PhonePe, GPay, Paytm) with 0% gateway fees and instant inventory lock.\n' +
        '2. **Pay at Hotel:** Reserve your slot online and pay cash or UPI at the front desk when you arrive.';
    }

    if (q.includes('contact') || q.includes('phone') || q.includes('number') || q.includes('direction') || q.includes('location') || q.includes('map') || q.includes('address')) {
      return '📍 **Hotel Contact Details & Directions:**\n\n' +
        'For verified guest safety and hotel partner privacy, the exact hotel phone number and turn-by-turn Google Maps navigation unlock automatically in your booking voucher right after your reservation is confirmed.';
    }

    if (q.includes('commission') || q.includes('host') || q.includes('partner') || q.includes('list') || q.includes('earn') || q.includes('owner')) {
      return '🤝 **Partner With SNAPSlot:**\n\n' +
        '• **Free Listing:** Hotel & PG owners can list properties for free via the Partner Portal.\n' +
        '• **Transparent 15% Commission:** SNAPSlot retains only 15% on confirmed stays; hosts receive 85% net earnings.\n' +
        '• **Direct Weekly Payouts:** Automated ledger settlements deposited directly to your bank account.';
    }

    if (q.includes('study') || q.includes('gaming') || q.includes('ps5') || q.includes('pc') || q.includes('library') || q.includes('pod')) {
      return '🎧 **Study Pods & Gaming Arenas:**\n\n' +
        '• **Study Pods:** Sound-dampened individual study cabins with ergonomic chairs, charging sockets, and high-speed Wi-Fi for uninterrupted study sessions.\n' +
        '• **Gaming Arenas:** High-end RTX 4080 PC battle stations and PlayStation 5 lounges bookable by the hour!';
    }

    return 'Namaste! Welcome to **SNAPSlot** — India’s premier hourly micro-stay and co-living platform.\n\n' +
      'You can ask me about:\n' +
      '• Flexible Hourly Stays (2h, 4h, 6h, 12h, 24h)\n' +
      '• Verified PG & Co-Living Spaces in Lucknow\n' +
      '• SecurePass™ QR 10-Second Express Check-in\n' +
      '• 100% Refund Cancellation Rules\n' +
      '• Payment Options (UPI QR & Pay at Hotel)\n' +
      '• Partner Property Listings & 15% Commission';
  };

  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend || input).trim();
    if (!query || isLoading) return;

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: query,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/v1/ai/concierge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: query })
      });

      if (response.ok) {
        const data = await response.json();
        if (data?.data?.text) {
          const aiMsg: ChatMessage = {
            id: `ai-${Date.now()}`,
            sender: 'ai',
            text: data.data.text,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          };
          setMessages(prev => [...prev, aiMsg]);
          setIsLoading(false);
          return;
        }
      }
    } catch {
      // Fallback to local intelligence if API endpoint is unreachable
    }

    // Local SNAPSlot AI Engine
    setTimeout(() => {
      const fallbackReply = getKnowledgeResponse(query);
      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: fallbackReply,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, aiMsg]);
      setIsLoading(false);
    }, 350);
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 font-sans">
      {/* Floating Trigger Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="group flex items-center gap-2.5 px-4 py-3 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:to-indigo-800 text-white rounded-full shadow-2xl hover:shadow-blue-500/30 transition-all duration-300 transform hover:scale-105 active:scale-95 border border-white/20"
          aria-label="Open SNAPSlot AI Chat"
        >
          <div className="relative">
            <Bot className="w-5 h-5 text-white animate-bounce" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full ring-2 ring-blue-600" />
          </div>
          <span className="text-xs font-black tracking-wide">Chat with SNAPSlot AI</span>
          <Sparkles className="w-3.5 h-3.5 text-amber-300 opacity-80" />
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div className="w-[92vw] sm:w-[380px] h-[540px] max-h-[82vh] bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-6 duration-300">
          
          {/* Header */}
          <div className="p-4 bg-gradient-to-r from-blue-600 to-indigo-700 text-white flex items-center justify-between shadow-md">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                <Bot className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <h3 className="text-sm font-black leading-tight flex items-center gap-1.5">
                  <span>SNAPSlot AI Concierge</span>
                  <Sparkles className="w-3 h-3 text-amber-300" />
                </h3>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-[10px] text-blue-100 font-medium">Online • Instant Answers</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
              aria-label="Close Chat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Message Thread */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-slate-50/60 text-xs">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-2.5 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.sender === 'ai' && (
                  <div className="w-7 h-7 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                    <Bot className="w-4 h-4" />
                  </div>
                )}
                
                <div
                  className={`max-w-[80%] rounded-2xl p-3.5 leading-relaxed shadow-sm whitespace-pre-line ${
                    msg.sender === 'user'
                      ? 'bg-blue-600 text-white rounded-tr-none font-medium'
                      : 'bg-white text-slate-800 border border-slate-200/80 rounded-tl-none font-normal'
                  }`}
                >
                  <p>{msg.text}</p>
                  <span
                    className={`text-[9px] mt-1.5 block text-right font-medium ${
                      msg.sender === 'user' ? 'text-blue-100' : 'text-slate-400'
                    }`}
                  >
                    {msg.time}
                  </span>
                </div>

                {msg.sender === 'user' && (
                  <div className="w-7 h-7 rounded-xl bg-slate-800 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))}

            {isLoading && (
              <div className="flex gap-2 items-center text-slate-500 text-[11px] font-medium animate-pulse pl-9">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-600" />
                <span>SNAPSlot AI is typing...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Suggestion Pills */}
          <div className="p-2.5 bg-white border-t border-slate-100 overflow-x-auto flex gap-1.5 no-scrollbar">
            {QUICK_QUESTIONS.map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(q)}
                className="whitespace-nowrap px-2.5 py-1 bg-slate-100 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 border border-slate-200 rounded-full text-[10px] font-bold text-slate-700 transition-colors shrink-0"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything about SNAPSlot..."
              className="flex-1 bg-slate-100 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 font-medium placeholder:text-slate-400"
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="w-9 h-9 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white flex items-center justify-center transition-all shadow-md active:scale-95 shrink-0"
              aria-label="Send Message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

        </div>
      )}
    </div>
  );
};
