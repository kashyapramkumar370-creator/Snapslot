import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, Phone, Lock, User, Building2, AlertCircle, ShieldCheck, FileText } from 'lucide-react';
import { useAppStore } from '@/services/store';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export const Register: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'host' ? 'host' : 'customer';

  const { setCurrentUser, registeredUsers } = useAppStore();

  const [role, setRole] = useState<'customer' | 'host'>(initialRole);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [hotelName, setHotelName] = useState('');
  const [govtIdType, setGovtIdType] = useState('Aadhaar Card');
  const [govtIdNumber, setGovtIdNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 4) {
      setError('Password must be at least 4 characters long.');
      return;
    }
    if (!agreeTerms) {
      setError('You must accept the SnapSlot Terms & Conditions.');
      return;
    }

    const existing = registeredUsers.find(u => u.email.toLowerCase() === email.trim().toLowerCase());
    if (existing) {
      setError('An account with this email address already exists. Please sign in instead.');
      return;
    }

    setIsLoading(true);

    setTimeout(() => {
      const newProfile = {
        id: 'usr-' + Math.random().toString(36).substring(2, 9),
        email: email.trim().toLowerCase(),
        full_name: role === 'host' && hotelName ? `${name} (${hotelName})` : name,
        phone,
        role: role,
        city: 'Lucknow',
        wallet_balance: 0, // Fresh user has 0 coins
        govt_id_type: role === 'customer' && govtIdNumber ? govtIdType : undefined,
        govt_id_number: role === 'customer' && govtIdNumber ? govtIdNumber.trim() : undefined,
        id_verified: false, // Fresh user is unverified until hotel physical check-in
        created_at: new Date().toISOString()
      };

      setCurrentUser(newProfile);
      if (role === 'host') {
        navigate('/host/dashboard');
      } else {
        navigate('/search');
      }
      setIsLoading(false);
    }, 700);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-flex items-center gap-3 mb-6">
          <img src="/logo.jpg" alt="SnapSlot" className="w-12 h-12 rounded-2xl object-cover ring-2 ring-slate-200 shadow-md" />
          <span className="text-2xl font-black tracking-tight text-slate-900">
            SNAP<span className="text-blue-600">SLOT</span>
          </span>
        </Link>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">Create your account</h2>
        <p className="mt-2 text-xs text-slate-600 font-medium">
          Already registered?{' '}
          <Link to={`/login?role=${role}`} className="font-bold text-blue-600 hover:text-blue-700 hover:underline">
            Sign in here
          </Link>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white border border-slate-200 py-8 px-6 sm:rounded-3xl sm:px-10 shadow-xl space-y-6">
          
          {/* Two Roles: Customer vs List Your Hotel */}
          <div className="grid grid-cols-2 gap-1.5 p-1.5 bg-slate-100 rounded-2xl">
            <button
              type="button"
              onClick={() => { setRole('customer'); setError(null); }}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all ${
                role === 'customer'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="w-4 h-4 text-blue-600" />
              <span>Customer</span>
            </button>

            <button
              type="button"
              onClick={() => { setRole('host'); setError(null); }}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all ${
                role === 'host'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Building2 className="w-4 h-4 text-emerald-600" />
              <span>List Your Hotel</span>
            </button>
          </div>

          {error && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                {role === 'customer' ? 'Customer Full Name' : 'Hotel Owner / Manager Name'}
              </label>
              <Input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={role === 'customer' ? 'e.g. Aditya Verma' : 'e.g. Rajesh Khanna'}
                icon={<User className="w-4 h-4" />}
              />
            </div>

            {role === 'host' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Hotel / Property Name
                </label>
                <Input
                  type="text"
                  required
                  value={hotelName}
                  onChange={(e) => setHotelName(e.target.value)}
                  placeholder="e.g. Heritage Residency Hazratganj"
                  icon={<Building2 className="w-4 h-4" />}
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Email Address</label>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                icon={<Mail className="w-4 h-4" />}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Mobile Phone Number</label>
              <Input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                icon={<Phone className="w-4 h-4" />}
              />
            </div>

            {role === 'customer' && (
              <div className="p-3.5 bg-blue-50/60 border border-blue-100 rounded-2xl space-y-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                  <span className="text-xs font-bold text-slate-800">Govt ID Proof (For faster check-in)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">ID Document Type</label>
                    <select
                      value={govtIdType}
                      onChange={(e) => setGovtIdType(e.target.value)}
                      className="w-full text-xs font-semibold bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="Aadhaar Card">Aadhaar Card</option>
                      <option value="Driving License">Driving License</option>
                      <option value="Voter ID">Voter ID</option>
                      <option value="Passport">Passport</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">ID Number</label>
                    <Input
                      type="text"
                      value={govtIdNumber}
                      onChange={(e) => setGovtIdNumber(e.target.value)}
                      placeholder="e.g. 5678 1234 9012"
                      icon={<FileText className="w-4 h-4" />}
                    />
                  </div>
                </div>
                <p className="text-[10px] text-slate-500">Original ID must be presented physically by guests at hotel check-in.</p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Password</label>
                <Input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  icon={<Lock className="w-4 h-4" />}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Confirm</label>
                <Input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  icon={<Lock className="w-4 h-4" />}
                />
              </div>
            </div>

            <label className="flex items-start gap-2 pt-2 text-xs text-slate-600 font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>
                I agree to the SnapSlot{' '}
                <Link to="/terms" className="text-blue-600 font-bold hover:underline">Terms</Link> and{' '}
                <Link to="/privacy-policy" className="text-blue-600 font-bold hover:underline">Privacy Policy</Link>.
              </span>
            </label>

            <Button type="submit" variant="primary" size="lg" className="w-full font-bold shadow-md" isLoading={isLoading}>
              Register as {role === 'customer' ? 'Customer' : 'Hotel Partner'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};
