import React, { useState, useEffect, useMemo, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInAnonymously, 
  onAuthStateChanged,
  signInWithCustomToken,
  signOut
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  query, 
  onSnapshot, 
  serverTimestamp, 
  orderBy,
  where,
  updateDoc
} from 'firebase/firestore';
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend 
} from 'recharts';
import { 
  LayoutDashboard, 
  PlusCircle, 
  History, 
  Users, 
  LogOut, 
  Search, 
  Download, 
  RefreshCw, 
  Camera,
  MapPin,
  CheckCircle,
  Clock,
  User,
  Briefcase,
  Menu,
  X,
  FileText,
  Filter,
  Lock,
  Eye,
  EyeOff
} from 'lucide-react';

// --- Firebase Initialization ---
const firebaseConfig = JSON.parse(import.meta.env.VITE_FIREBASE_CONFIG || '{}');
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);
const appId = import.meta.env.VITE_APP_ID || 'default-app-id';
const apiKey = import.meta.env.VITE_GEMINI_API_KEY || ""; // API Key injected by environment
const geminiModel = import.meta.env.VITE_GEMINI_MODEL || 'text-bison-001';

// Debug log untuk environment variables
console.log('=== Environment Debug ===');
console.log('VITE_GEMINI_API_KEY exists:', !!apiKey);
console.log('API Key length:', apiKey.length);
console.log('Using Gemini model:', geminiModel);
console.log('Firebase Project:', firebaseConfig.projectId);
console.log('========================');

// --- Data Konstanta & Kredensial ---
const USERS_MOCK = [
  { id: 'admin_01', username: 'admin', password: '123', name: 'Super Admin', role: 'admin', jabatan: 'IT Administrator', nip: '19900101' },
  { id: 'staff_01', username: 'awaludin', password: '123', name: 'Awaludin', role: 'staff', jabatan: 'IT Support', nip: '19950520' },
  { id: 'staff_02', username: 'haikal', password: '123', name: 'Haikal', role: 'staff', jabatan: 'Network Engineer', nip: '19960812' },
  { id: 'staff_03', username: 'agus', password: '123', name: 'Agus', role: 'staff', jabatan: 'Hardware Specialist', nip: '19940315' },
  { id: 'staff_04', username: 'eko', password: '123', name: 'Eko', role: 'staff', jabatan: 'IT Support', nip: '19971130' },
  { id: 'head_01', username: 'kabiro', password: '123', name: 'Kepala Biro', role: 'head', jabatan: 'Kepala Biro IT', nip: '19850210' },
];

const LOCATIONS = ['Gedung A', 'Gedung B', 'Lab Komputer 1', 'Lab Komputer 2', 'Kantor Guru', 'Server Room', 'Lainnya'];
const CATEGORIES = ['Maintenance', 'Network', 'Software Support', 'Hardware Repair', 'Instalasi', 'Lainnya'];
const STATUSES = ['On Process', 'Pending', 'Selesai'];
const COLORS = ['#10B981', '#3B82F6', '#F59E0B', '#EF4444', '#8B5CF6', '#6366F1'];

// --- Komponen UI Helper ---
const Card = ({ children, className = '' }) => (
  <div className={`bg-white rounded-xl shadow-sm border border-gray-100 p-4 ${className}`}>
    {children}
  </div>
);

const StatCard = ({ title, value, icon: Icon, colorClass, subtitle }) => (
  <Card className="flex items-center space-x-4 border-l-4 border-l-transparent hover:border-l-emerald-500 transition-all">
    <div className={`p-3 rounded-full ${colorClass} bg-opacity-10`}>
      <Icon className={`w-6 h-6 ${colorClass.replace('bg-', 'text-')}`} />
    </div>
    <div>
      <p className="text-sm text-gray-500 font-medium">{title}</p>
      <h3 className="text-2xl font-bold text-gray-800">{value}</h3>
      {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
    </div>
  </Card>
);

const Button = ({ children, onClick, variant = 'primary', className = '', type = 'button', disabled = false }) => {
  const baseStyle = "px-4 py-2 rounded-lg font-medium transition-all duration-200 flex items-center justify-center gap-2 focus:outline-none focus:ring-2 focus:ring-offset-2 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed";
  const variants = {
    primary: "bg-emerald-600 text-white hover:bg-emerald-700 focus:ring-emerald-500 shadow-md shadow-emerald-200",
    secondary: "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 focus:ring-gray-200",
    danger: "bg-red-50 text-red-600 hover:bg-red-100 focus:ring-red-500",
    ghost: "bg-transparent text-gray-600 hover:bg-gray-100"
  };
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`${baseStyle} ${variants[variant]} ${className}`}>
      {children}
    </button>
  );
};

// --- Komponen Utama Aplikasi ---

export default function App() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [currentUserProfile, setCurrentUserProfile] = useState(null); 
  const [logs, setLogs] = useState([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false); 

  // --- Auth & Data Fetching ---
  useEffect(() => {
    const initAuth = async () => {
      if (import.meta.env.VITE_INITIAL_AUTH_TOKEN) {
        await signInWithCustomToken(auth, import.meta.env.VITE_INITIAL_AUTH_TOKEN);
      } else {
        await signInAnonymously(auth);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (u) => setUser(u));
    return () => unsubscribe();
  }, []);

  // Fetch Data Real-time
  useEffect(() => {
    if (!user) return;
    const q = collection(db, 'work_logs');
    const unsubscribeLogs = onSnapshot(q, (snapshot) => {
      const logsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      logsData.sort((a, b) => new Date(b.date + 'T' + b.startTime) - new Date(a.date + 'T' + a.startTime));
      setLogs(logsData);
    }, (error) => console.error("Error fetching logs:", error));
    return () => unsubscribeLogs();
  }, [user]);

  const handleLogin = (profile) => {
    setCurrentUserProfile(profile);
    setActiveTab('dashboard');
  };

  const handleLogout = () => {
    setCurrentUserProfile(null);
    setActiveTab('dashboard');
  };

  // --- View Login ---
  if (!currentUserProfile) {
    return <LoginView onLogin={handleLogin} />;
  }

  // --- Layout Utama ---
  return (
    <div className="flex h-screen bg-gray-50 font-sans overflow-hidden">
      {/* Sidebar Desktop */}
      <aside className="hidden md:flex flex-col w-72 bg-white border-r border-gray-200 shadow-sm z-20">
        <div className="p-6 border-b border-gray-100 flex items-center gap-3">
          <div className="bg-emerald-600 p-2 rounded-lg shadow-emerald-200 shadow-md">
            <Briefcase className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="font-bold text-lg text-gray-800 block leading-none">IT Log NF</span>
            <span className="text-xs text-gray-400">System v2.0 AI</span>
          </div>
        </div>
        
        <nav className="flex-1 px-4 py-6 space-y-2">
          <NavButton icon={LayoutDashboard} label="Dashboard" active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} />
          
          {/* Menu Input hanya untuk Admin & Staff */}
          {currentUserProfile.role !== 'head' && (
            <NavButton icon={PlusCircle} label="Input Log Harian" active={activeTab === 'input'} onClick={() => setActiveTab('input')} />
          )}
          
          <NavButton icon={History} label="Riwayat & Laporan" active={activeTab === 'history'} onClick={() => setActiveTab('history')} />
          
          {/* Menu AI hanya untuk Admin & Staff */}
           {/** AI Assistant removed - feature disabled to focus on input & reporting */}

          <div className="pt-4 pb-2">
            <p className="px-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Pengaturan</p>
          </div>
          
          <NavButton icon={User} label="Profil Saya" active={activeTab === 'profile'} onClick={() => setActiveTab('profile')} />
          
          {currentUserProfile.role === 'admin' && (
            <NavButton icon={Users} label="Manajemen User" active={activeTab === 'users'} onClick={() => setActiveTab('users')} />
          )}
        </nav>

        <div className="p-4 border-t border-gray-100 bg-gray-50">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold border-2 border-white shadow-sm">
              {currentUserProfile.name.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-gray-900 truncate">{currentUserProfile.name}</p>
              <p className="text-xs text-gray-500 truncate capitalize">{currentUserProfile.jabatan}</p>
            </div>
          </div>
          <Button variant="ghost" className="w-full justify-start text-red-600 hover:bg-red-50 h-9 text-sm" onClick={handleLogout}>
            <LogOut className="w-4 h-4" /> Sign Out
          </Button>
        </div>
      </aside>

      {/* Mobile Sidebar & Overlay */}
      {isSidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm" onClick={() => setIsSidebarOpen(false)} />
      )}
      
      <div className={`fixed inset-y-0 left-0 z-50 w-72 bg-white transform transition-transform duration-300 md:hidden shadow-2xl ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-4 flex justify-between items-center border-b bg-emerald-600 text-white">
          <div className="flex items-center gap-2">
            <Briefcase className="w-5 h-5" />
            <span className="font-bold text-lg">IT Log NF</span>
          </div>
          <button onClick={() => setIsSidebarOpen(false)}><X className="w-6 h-6" /></button>
        </div>
        <nav className="p-4 space-y-2 overflow-y-auto max-h-[calc(100vh-80px)]">
          <NavButton icon={LayoutDashboard} label="Dashboard" active={activeTab === 'dashboard'} onClick={() => { setActiveTab('dashboard'); setIsSidebarOpen(false); }} />
          
          {currentUserProfile.role !== 'head' && (
            <NavButton icon={PlusCircle} label="Input Log" active={activeTab === 'input'} onClick={() => { setActiveTab('input'); setIsSidebarOpen(false); }} />
          )}
          
          <NavButton icon={History} label="Riwayat & Laporan" active={activeTab === 'history'} onClick={() => { setActiveTab('history'); setIsSidebarOpen(false); }} />
          
          {/** AI Assistant removed - feature disabled to focus on input & reporting */}
          
          <NavButton icon={User} label="Profil Saya" active={activeTab === 'profile'} onClick={() => { setActiveTab('profile'); setIsSidebarOpen(false); }} />
          <div className="my-4 border-t border-gray-100" />
          <Button variant="ghost" className="w-full justify-start text-red-600" onClick={handleLogout}>
            <LogOut className="w-4 h-4" /> Keluar
          </Button>
        </nav>
      </div>

      {/* Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Mobile Header */}
        <header className="md:hidden bg-white border-b border-gray-200 p-4 flex items-center justify-between sticky top-0 z-30 shadow-sm">
          <button onClick={() => setIsSidebarOpen(true)} className="p-2 -ml-2 hover:bg-gray-100 rounded-full">
            <Menu className="w-6 h-6 text-gray-700" />
          </button>
          <span className="font-bold text-gray-800">
            {activeTab === 'dashboard' ? 'Dashboard' : 
             activeTab === 'input' ? 'Input Log' :
             activeTab === 'ai' ? 'AI Assistant' :
             activeTab === 'history' ? 'Riwayat' : 'Profil'}
          </span>
          <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 text-xs font-bold">
             {currentUserProfile.name.charAt(0)}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto bg-gray-50 p-4 md:p-8">
          <div className="max-w-6xl mx-auto space-y-6">
            {activeTab === 'dashboard' && <DashboardView logs={logs} userRole={currentUserProfile.role} userId={currentUserProfile.id} />}
            {activeTab === 'input' && <InputLogView userProfile={currentUserProfile} onSuccess={() => setActiveTab('history')} />}
            {activeTab === 'history' && <HistoryView logs={logs} userProfile={currentUserProfile} />}
            {activeTab === 'ai' && (
              <div className="p-6">
                <Card>
                  <h3 className="text-lg font-bold">AI Assistant Dinonaktifkan</h3>
                  <p className="text-sm text-gray-500">Fitur AI Assistant sementara dinonaktifkan. Fokus saat ini pada input log dan pembuatan laporan.</p>
                </Card>
              </div>
            )}
            {activeTab === 'profile' && <ProfileView userProfile={currentUserProfile} setUserProfile={setCurrentUserProfile} />}
            {activeTab === 'users' && <UserManagementView users={USERS_MOCK} />}
          </div>
        </div>
      </main>
    </div>
  );
}

// --- VIEW COMPONENT: LOGIN ---

const LoginView = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    // Simulasi delay jaringan
    setTimeout(() => {
      const user = USERS_MOCK.find(u => u.username === username && u.password === password);
      
      if (user) {
        onLogin(user);
      } else {
        setError('Username atau password salah.');
        setIsLoading(false);
      }
    }, 800);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden">
        <div className="bg-emerald-600 p-8 text-center text-white">
          <div className="bg-white/20 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 backdrop-blur-sm">
            <Briefcase className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold">IT Log System</h1>
          <p className="text-emerald-100 text-sm">Nurul Fikri Islamic School</p>
        </div>

        <div className="p-8">
          <h2 className="text-xl font-bold text-gray-800 mb-6 text-center">Silahkan Login</h2>
          
          {error && (
            <div className="mb-4 p-3 bg-red-50 text-red-600 text-sm rounded-lg flex items-center gap-2 animate-pulse">
              <Lock className="w-4 h-4" /> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
              <div className="relative">
                <User className="absolute left-3 top-2.5 text-gray-400 w-5 h-5" />
                <input 
                  type="text" 
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-10 p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                  placeholder="Masukkan username"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 text-gray-400 w-5 h-5" />
                <input 
                  type={showPassword ? "text" : "password"} 
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                  placeholder="Masukkan password"
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <Button type="submit" className="w-full py-3 mt-2" disabled={isLoading}>
              {isLoading ? 'Memproses...' : 'Masuk Sistem'}
            </Button>
          </form>

          <div className="mt-6 pt-6 border-t border-gray-100">
            <p className="text-xs text-center text-gray-500 mb-2">Gunakan akun demo berikut:</p>
            <div className="bg-gray-50 p-3 rounded-lg text-xs text-gray-600 grid grid-cols-2 gap-2">
              <div><span className="font-bold">admin</span> / 123</div>
              <div><span className="font-bold">awaludin</span> / 123</div>
              <div><span className="font-bold">haikal</span> / 123</div>
              <div><span className="font-bold">kabiro</span> / 123</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- VIEW COMPONENT: AI CHAT ---

// AI Assistant removed — placeholder handled in render

const NavButton = ({ icon: Icon, label, active, onClick, isNew }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 relative
      ${active 
        ? 'bg-emerald-50 text-emerald-700 shadow-sm border border-emerald-100' 
        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 border border-transparent'
      }`}
  >
    <Icon className={`w-5 h-5 ${active ? 'text-emerald-600' : 'text-gray-400'}`} />
    <span className="flex-1 text-left">{label}</span>
    {isNew && (
      <span className="bg-indigo-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold ml-auto">
        NEW
      </span>
    )}
  </button>
);

// --- DASHBOARD, INPUT, HISTORY, PROFILE, USER MANAGEMENT (Reused with small updates) ---

const DashboardView = ({ logs, userRole, userId }) => {
  const relevantLogs = useMemo(() => {
    if (userRole === 'staff') {
      return logs.filter(l => l.userId === userId);
    }
    return logs;
  }, [logs, userRole, userId]);

  const today = new Date().toISOString().slice(0, 10);
  const todaysLogs = relevantLogs.filter(l => l.date === today);

  const stats = useMemo(() => {
    return {
      total: todaysLogs.length,
      done: todaysLogs.filter(l => l.status === 'Selesai').length,
      pending: todaysLogs.filter(l => l.status === 'Pending').length,
      hours: todaysLogs.reduce((acc, curr) => {
        if (curr.startTime && curr.endTime) {
          const start = parseInt(curr.startTime.split(':')[0]);
          const end = parseInt(curr.endTime.split(':')[0]);
          return acc + Math.max(0, end - start);
        }
        return acc;
      }, 0)
    };
  }, [todaysLogs]);

  const categoryData = useMemo(() => {
    const counts = {};
    relevantLogs.forEach(l => {
      counts[l.category] = (counts[l.category] || 0) + 1;
    });
    const data = Object.keys(counts).map(key => ({ name: key, value: counts[key] }));
    return data.length > 0 ? data : [{name: 'Belum ada data', value: 1}];
  }, [relevantLogs]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">
            Halo, {userRole === 'head' ? 'Pak Kepala Biro' : 'Semangat Pagi!'}
          </h2>
          <p className="text-gray-500">Berikut statistik kinerja {userRole === 'staff' ? 'Anda' : 'Tim IT'} hari ini ({today}).</p>
        </div>
        {userRole === 'head' && (
          <div className="bg-emerald-100 text-emerald-800 px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2">
            <Users className="w-4 h-4" /> Mode Monitor Staff
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Tiket Hari Ini" value={stats.total} icon={FileText} colorClass="bg-blue-500" subtitle="Total pekerjaan tercatat" />
        <StatCard title="Selesai" value={stats.done} icon={CheckCircle} colorClass="bg-emerald-500" subtitle="Pekerjaan tuntas" />
        <StatCard title="Pending" value={stats.pending} icon={Clock} colorClass="bg-amber-500" subtitle="Perlu tindak lanjut" />
        <StatCard title="Jam Kerja Efektif" value={`${stats.hours} Jam`} icon={History} colorClass="bg-purple-500" subtitle="Estimasi durasi" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 flex flex-col h-full">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-gray-800 flex items-center gap-2">
              <History className="w-5 h-5 text-gray-400" />
              Aktivitas Terkini
            </h3>
            <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded">Live Data</span>
          </div>
          <div className="space-y-3 overflow-y-auto max-h-[300px] pr-2 custom-scrollbar">
            {todaysLogs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-gray-400 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200">
                <Briefcase className="w-12 h-12 mb-2 opacity-50" />
                <p>Belum ada aktivitas tercatat hari ini.</p>
              </div>
            ) : (
              todaysLogs.map(log => (
                <div key={log.id} className="group flex items-start gap-4 p-4 bg-white border border-gray-100 rounded-xl hover:shadow-md hover:border-emerald-200 transition-all">
                  <div className={`mt-1 w-3 h-3 rounded-full flex-shrink-0 ${
                    log.status === 'Selesai' ? 'bg-emerald-500' : 'bg-amber-500 shadow-amber-200 shadow'
                  }`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start mb-1">
                      <h4 className="font-semibold text-gray-800 truncate pr-2">{log.category}</h4>
                      <span className="text-xs font-mono text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">{log.startTime} - {log.endTime}</span>
                    </div>
                    <p className="text-sm text-gray-600 line-clamp-2 mb-2">{log.description}</p>
                    <div className="flex items-center gap-3 text-xs text-gray-500">
                      <span className="flex items-center gap-1 bg-gray-50 px-2 py-1 rounded border border-gray-100">
                        <MapPin className="w-3 h-3" /> {log.location}
                      </span>
                      {userRole !== 'staff' && (
                        <span className="flex items-center gap-1 font-medium text-emerald-600">
                          <User className="w-3 h-3" /> {log.userName}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="flex flex-col">
          <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
            <PieChart className="w-5 h-5 text-gray-400" />
            Distribusi Kategori
          </h3>
          <div className="flex-1 min-h-[250px] relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                  itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                />
                <Legend iconType="circle" layout="horizontal" verticalAlign="bottom" wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none pb-8">
              <div className="text-center">
                <span className="block text-2xl font-bold text-gray-800">{relevantLogs.length}</span>
                <span className="text-xs text-gray-500">Total Tiket</span>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

const InputLogView = ({ userProfile, onSuccess }) => {
  const [formData, setFormData] = useState({
    date: new Date().toISOString().slice(0, 10),
    startTime: '08:00',
    endTime: '09:00',
    location: LOCATIONS[0],
    customLocation: '',
    category: CATEGORIES[0],
    customCategory: '',
    description: '',
    status: 'On Process', // Ubah default status menjadi On Process
    hasPhoto: false,
    photoFile: null
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setErrorMsg(''); // Clear error message when user makes changes
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Only resize if file is larger than 500KB to speed up UX
    if (file.size > 500 * 1024) {
      const resizeImageFile = (file, maxWidth = 1280, quality = 0.75) => {
        return new Promise((resolve, reject) => {
          try {
            const img = new Image();
            const url = URL.createObjectURL(file);
            img.onload = () => {
              const canvas = document.createElement('canvas');
              const ctx = canvas.getContext('2d');
              let { width, height } = img;
              if (width > maxWidth) {
                const ratio = maxWidth / width;
                width = Math.round(width * ratio);
                height = Math.round(height * ratio);
              }
              canvas.width = width;
              canvas.height = height;
              ctx.drawImage(img, 0, 0, width, height);
              canvas.toBlob((blob) => {
                URL.revokeObjectURL(url);
                if (blob) resolve(blob);
                else reject(new Error('Failed to convert canvas to blob'));
              }, 'image/jpeg', quality);
            };
            img.onerror = (err) => {
              URL.revokeObjectURL(url);
              reject(err);
            };
            img.src = url;
          } catch (err) {
            reject(err);
          }
        });
      };

      resizeImageFile(file).then((blob) => {
        const resizedFile = new File([blob], file.name, { type: blob.type });
        setFormData(prev => ({ ...prev, hasPhoto: true, photoFile: resizedFile }));
      }).catch((err) => {
        console.warn('Image resize failed, using original file', err);
        setFormData(prev => ({ ...prev, hasPhoto: true, photoFile: file }));
      });
    } else {
      // File is small enough, use as-is without resizing
      setFormData(prev => ({ ...prev, hasPhoto: true, photoFile: file }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setIsSubmitting(true);

    try {
      // Validasi Firebase connection
      if (!db) {
        setErrorMsg('⚠️ Firebase belum dikonfigurasi. Silakan set VITE_FIREBASE_CONFIG di .env.local');
        setIsSubmitting(false);
        return;
      }

      const finalLocation = formData.location === 'Lainnya' ? formData.customLocation : formData.location;
      const finalCategory = formData.category === 'Lainnya' ? formData.customCategory : formData.category;

      // Validasi form
      if (!finalLocation.trim()) {
        setErrorMsg('❌ Lokasi tidak boleh kosong!');
        setIsSubmitting(false);
        return;
      }

      if (!finalCategory.trim()) {
        setErrorMsg('❌ Kategori tidak boleh kosong!');
        setIsSubmitting(false);
        return;
      }

      if (!formData.description.trim()) {
        setErrorMsg('❌ Deskripsi tidak boleh kosong!');
        setIsSubmitting(false);
        return;
      }

      // Start Firestore save immediately without waiting for photo upload
      const payload = {
        userId: userProfile.id,
        userName: userProfile.name,
        userRole: userProfile.role,
        date: formData.date,
        startTime: formData.startTime,
        endTime: formData.endTime,
        location: finalLocation,
        category: finalCategory,
        description: formData.description,
        status: formData.status,
        hasPhoto: formData.hasPhoto,
        photoUrl: null, // Initially null, will be updated after upload completes
        createdAt: serverTimestamp()
      };

      const workLogsRef = collection(db, 'work_logs');
      const docRef = await addDoc(workLogsRef, payload);
      
      console.log('Document added with ID:', docRef.id);
      setSuccessMsg('✅ Log pekerjaan berhasil disimpan!');
      
      // Reset form immediately for better UX
      setFormData({
        date: new Date().toISOString().slice(0, 10),
        startTime: '08:00',
        endTime: '09:00',
        location: LOCATIONS[0],
        customLocation: '',
        category: CATEGORIES[0],
        customCategory: '',
        description: '',
        status: 'On Process',
        hasPhoto: false,
        photoFile: null
      });

      // Upload photo in background after save completes
      if (formData.photoFile) {
        try {
          const file = formData.photoFile;
          const safeName = file.name.replace(/\s+/g, '_');
          const storagePath = `work_logs/${Date.now()}_${safeName}`;
          const sRef = storageRef(storage, storagePath);
          await uploadBytes(sRef, file);
          const photoUrl = await getDownloadURL(sRef);
          
          // Update document with photoUrl after upload completes
          await updateDoc(docRef, { photoUrl });
          console.log('Photo uploaded and document updated:', photoUrl);
        } catch (uploadErr) {
          console.error('Background photo upload gagal:', uploadErr);
          // Don't show error to user since main save already succeeded
        }
      }

      setTimeout(() => {
        setSuccessMsg('');
        onSuccess();
      }, 1500);
    } catch (error) {
      console.error('Submit Error:', error);
      
      // Detailed error messages
      if (error.code === 'permission-denied') {
        setErrorMsg('❌ Tidak memiliki izin. Periksa Firestore Rules atau Firebase config Anda.');
      } else if (error.code === 'not-found') {
        setErrorMsg('❌ Database belum siap. Pastikan Firestore sudah diinisialisasi di Firebase Console.');
      } else if (error.message.includes('offline')) {
        setErrorMsg('❌ Tidak ada koneksi internet. Periksa koneksi Anda.');
      } else {
        setErrorMsg(`❌ Error: ${error.message || 'Gagal menyimpan log pekerjaan'}`);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto animate-slide-up">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Input Log Harian</h2>
        <p className="text-gray-500 text-sm">Catat detail pekerjaan Anda hari ini.</p>
      </div>
      
      {successMsg && (
        <div className="mb-6 p-4 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-100 flex items-center gap-3 shadow-sm animate-pulse">
          <div className="bg-emerald-100 p-2 rounded-full">
            <CheckCircle className="w-5 h-5" />
          </div>
          <span className="font-medium">{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-xl border border-red-100 flex items-center gap-3 shadow-sm">
          <div className="bg-red-100 p-2 rounded-full">
            <Lock className="w-5 h-5" />
          </div>
          <span className="font-medium text-sm">{errorMsg}</span>
        </div>
      )}

      <Card className="border-t-4 border-t-emerald-500">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase mb-1.5">Tanggal</label>
              <input type="date" name="date" required value={formData.date} onChange={handleChange} className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase mb-1.5">Mulai</label>
              <input type="time" name="startTime" required value={formData.startTime} onChange={handleChange} className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase mb-1.5">Selesai</label>
              <input type="time" name="endTime" required value={formData.endTime} onChange={handleChange} className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase mb-1.5">Lokasi</label>
              <select name="location" value={formData.location} onChange={handleChange} className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none">
                {LOCATIONS.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
              {formData.location === 'Lainnya' && (
                <input type="text" name="customLocation" placeholder="Tulis nama gedung/ruangan..." value={formData.customLocation} onChange={handleChange} className="mt-3 w-full p-2.5 border-emerald-300 bg-emerald-50/50 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500" required />
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase mb-1.5">Kategori Pekerjaan</label>
              <select name="category" value={formData.category} onChange={handleChange} className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none">
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              {formData.category === 'Lainnya' && (
                <input type="text" name="customCategory" placeholder="Tulis jenis pekerjaan..." value={formData.customCategory} onChange={handleChange} className="mt-3 w-full p-2.5 border-emerald-300 bg-emerald-50/50 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500" required />
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase mb-1.5">Deskripsi Detail</label>
            <textarea name="description" rows="3" required value={formData.description} onChange={handleChange} className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" placeholder="Contoh: Memperbaiki printer Epson di TU..."></textarea>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase mb-1.5">Status</label>
              <div className="relative">
                <select name="status" value={formData.status} onChange={handleChange} className="w-full p-2.5 pl-9 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none appearance-none">
                  {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <div className={`absolute left-3 top-3 w-3 h-3 rounded-full pointer-events-none ${
                   formData.status === 'Selesai' ? 'bg-emerald-500' : 
                   formData.status === 'Pending' ? 'bg-amber-500' : 'bg-blue-500'
                }`} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase mb-1.5">Foto Bukti (Opsional)</label>
              <label className={`flex flex-col items-center justify-center p-3 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${formData.hasPhoto ? 'border-emerald-400 bg-emerald-50' : 'border-gray-300 hover:bg-gray-50'}`}>
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                {formData.hasPhoto ? (
                  <div className="flex items-center gap-2 text-emerald-700">
                    <CheckCircle className="w-5 h-5" />
                    <span className="text-sm font-medium">Foto Siap Upload</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-gray-500">
                    <Camera className="w-5 h-5" />
                    <span className="text-sm">Ambil / Pilih Foto</span>
                  </div>
                )}
              </label>
            </div>
          </div>

          <div className="pt-4">
            <Button type="submit" variant="primary" className="w-full py-3 text-lg shadow-lg shadow-emerald-200" disabled={isSubmitting}>
              {isSubmitting ? 'Sedang Menyimpan...' : 'Simpan Laporan'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

const HistoryView = ({ logs, userProfile }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });

  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      if (userProfile.role === 'staff' && log.userId !== userProfile.id) return false;

      const searchLower = searchTerm.toLowerCase();
      const matchesSearch = 
        log.description.toLowerCase().includes(searchLower) ||
        log.category.toLowerCase().includes(searchLower) ||
        log.location.toLowerCase().includes(searchLower) ||
        (log.userName && log.userName.toLowerCase().includes(searchLower));

      let matchesDate = true;
      if (dateRange.start) matchesDate = matchesDate && log.date >= dateRange.start;
      if (dateRange.end) matchesDate = matchesDate && log.date <= dateRange.end;

      return matchesSearch && matchesDate;
    });
  }, [logs, userProfile, searchTerm, dateRange]);

  const handleExport = () => {
    const headers = ["Tanggal", "Nama Staff", "Waktu", "Kategori", "Lokasi", "Deskripsi", "Status", "Foto URL"];
    const rows = filteredLogs.map(l => [
      l.date,
      l.userName,
      `${l.startTime} - ${l.endTime}`,
      l.category,
      l.location,
      `"${l.description.replace(/"/g, '""')}"`,
      l.status,
      l.photoUrl || ''
    ]);
    
    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Laporan_IT_NF_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Riwayat & Laporan</h2>
          <p className="text-gray-500 text-sm">Rekapitulasi data pekerjaan IT.</p>
        </div>
        <div className="flex gap-2">
           <Button variant="secondary" onClick={() => {}} className="text-sm hidden md:flex">
             <RefreshCw className="w-4 h-4" /> Sync
           </Button>
           <Button variant="primary" onClick={handleExport} className="text-sm w-full md:w-auto">
             <Download className="w-4 h-4" /> Export Excel (.csv)
           </Button>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-6 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input 
            type="text" 
            placeholder="Cari deskripsi, lokasi..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 p-2.5 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
          />
        </div>
        <div className="md:col-span-3">
          <input 
            type="date" 
            value={dateRange.start}
            onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
            className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <div className="md:col-span-3 flex items-center gap-2">
          <span className="text-gray-400 text-sm hidden md:inline">-</span>
          <input 
            type="date" 
            value={dateRange.end}
            onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
            className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      <div className="hidden md:block bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/50 border-b border-gray-200 text-xs uppercase text-gray-500 font-bold tracking-wider">
                <th className="p-5">Waktu</th>
                {userProfile.role !== 'staff' && <th className="p-5">Petugas</th>}
                <th className="p-5">Kategori & Lokasi</th>
                <th className="p-5 w-1/3">Deskripsi</th>
                <th className="p-5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan="5" className="p-12 text-center text-gray-400 flex flex-col items-center justify-center w-full">
                     <Filter className="w-10 h-10 mb-2 opacity-20" />
                     Data tidak ditemukan.
                  </td>
                </tr>
              ) : (
                filteredLogs.map(log => (
                  <tr key={log.id} className="hover:bg-emerald-50/30 transition-colors group">
                    <td className="p-5 whitespace-nowrap align-top">
                      <div className="font-bold text-gray-800">{new Date(log.date).toLocaleDateString('id-ID', {day: 'numeric', month: 'short'})}</div>
                      <div className="text-gray-500 text-xs font-mono bg-gray-100 inline-block px-1 rounded mt-1">{log.startTime} - {log.endTime}</div>
                    </td>
                    {userProfile.role !== 'staff' && (
                      <td className="p-5 align-top">
                        <div className="font-semibold text-emerald-700">{log.userName}</div>
                        <div className="text-xs text-gray-400 capitalize">{log.userRole}</div>
                      </td>
                    )}
                    <td className="p-5 align-top">
                      <div className="text-gray-900 font-medium mb-1">{log.category}</div>
                      <div className="text-gray-500 text-xs flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {log.location}
                      </div>
                    </td>
                    <td className="p-5 align-top">
                       <p className="text-gray-600 text-sm leading-relaxed">{log.description}</p>
                       {log.hasPhoto && (
                         <span className="inline-flex items-center gap-1 mt-2 text-xs text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                           <Camera className="w-3 h-3" /> Ada Foto
                         </span>
                       )}
                    </td>
                    <td className="p-5 align-top text-center">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${
                        log.status === 'Selesai' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                        log.status === 'Pending' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                        'bg-blue-50 text-blue-700 border-blue-200'
                      }`}>
                        {log.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="md:hidden space-y-4">
        {filteredLogs.map(log => (
          <div key={log.id} className="bg-white p-4 rounded-xl shadow-sm border border-gray-200">
            <div className="flex justify-between items-start mb-3">
              <div>
                <span className="text-xs font-bold text-gray-500 uppercase">{log.date} • {log.startTime}</span>
                <h4 className="font-bold text-gray-800 mt-1">{log.category}</h4>
              </div>
              <span className={`px-2 py-1 rounded text-xs font-bold ${
                 log.status === 'Selesai' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
              }`}>{log.status}</span>
            </div>
            {userProfile.role !== 'staff' && (
              <div className="flex items-center gap-2 mb-2 text-sm text-emerald-700 font-medium bg-emerald-50 p-2 rounded">
                <User className="w-4 h-4" /> {log.userName}
              </div>
            )}
            <p className="text-sm text-gray-600 mb-3 border-l-2 border-gray-200 pl-3">{log.description}</p>
            <div className="flex items-center justify-between text-xs text-gray-500 pt-3 border-t border-gray-100">
              <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {log.location}</span>
              {log.hasPhoto && <span className="flex items-center gap-1 text-blue-600"><Camera className="w-3 h-3" /> Foto</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const ProfileView = ({ userProfile, setUserProfile }) => {
  const [editMode, setEditMode] = useState(false);
  const [data, setData] = useState({ ...userProfile, email: 'user@nf.sch.id' });

  const handleSave = () => {
    setUserProfile({ ...userProfile, ...data });
    setEditMode(false);
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Profil Pengguna</h2>
      <Card className="p-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-50 rounded-bl-full -mr-8 -mt-8 pointer-events-none" />

        <div className="flex flex-col md:flex-row items-center gap-6 mb-8 relative z-10">
          <div className="w-24 h-24 bg-gradient-to-br from-emerald-400 to-teal-600 rounded-full flex items-center justify-center text-4xl font-bold text-white shadow-lg border-4 border-white">
            {data.name.charAt(0)}
          </div>
          <div className="text-center md:text-left">
            <h3 className="text-2xl font-bold text-gray-900">{data.name}</h3>
            <p className="text-emerald-600 font-medium text-lg">{data.jabatan}</p>
            <div className="flex items-center justify-center md:justify-start gap-2 mt-2">
               <span className="px-3 py-1 bg-gray-100 text-gray-600 text-xs rounded-full font-mono">NIP: {data.nip || '88291029'}</span>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="group">
              <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Nama Lengkap</label>
              <input 
                disabled={!editMode} 
                value={data.name} 
                onChange={e => setData({...data, name: e.target.value})}
                className="w-full p-2 border-b-2 border-gray-100 focus:border-emerald-500 bg-transparent outline-none disabled:text-gray-700 font-medium transition-colors"
              />
            </div>
             <div className="group">
              <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Username (Login)</label>
              <input 
                disabled
                value={data.username} 
                className="w-full p-2 border-b-2 border-gray-100 bg-transparent outline-none text-gray-500 font-medium cursor-not-allowed"
              />
            </div>
            <div className="group">
              <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Jabatan</label>
              <input 
                disabled={!editMode} 
                value={data.jabatan} 
                onChange={e => setData({...data, jabatan: e.target.value})}
                className="w-full p-2 border-b-2 border-gray-100 focus:border-emerald-500 bg-transparent outline-none disabled:text-gray-700 font-medium transition-colors"
              />
            </div>
            <div className="group">
              <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Email Sekolah</label>
              <input 
                disabled={!editMode} 
                value={data.email} 
                onChange={e => setData({...data, email: e.target.value})}
                className="w-full p-2 border-b-2 border-gray-100 focus:border-emerald-500 bg-transparent outline-none disabled:text-gray-700 font-medium transition-colors"
              />
            </div>
          </div>
        </div>

        <div className="mt-10 flex justify-end gap-3 pt-6 border-t border-gray-100">
          {editMode ? (
            <>
              <Button variant="ghost" onClick={() => setEditMode(false)}>Batal</Button>
              <Button variant="primary" onClick={handleSave}>Simpan Perubahan</Button>
            </>
          ) : (
            <Button variant="secondary" className="border-emerald-200 text-emerald-700 hover:bg-emerald-50" onClick={() => setEditMode(true)}>Edit Profil</Button>
          )}
        </div>
      </Card>
    </div>
  );
};

const UserManagementView = ({ users }) => (
  <div className="space-y-6">
    <div className="flex justify-between items-center">
      <h2 className="text-2xl font-bold text-gray-800">Manajemen User</h2>
      <Button variant="primary"><PlusCircle className="w-4 h-4" /> Tambah User</Button>
    </div>
    
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {users.map(u => (
        <Card key={u.id} className="hover:shadow-md transition-all border-l-4 border-l-transparent hover:border-l-emerald-500">
          <div className="flex justify-between items-start mb-4">
            <div className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold
              ${u.role === 'admin' ? 'bg-purple-100 text-purple-700' : 
                u.role === 'head' ? 'bg-orange-100 text-orange-700' : 
                'bg-blue-100 text-blue-700'}`}>
              {u.name.charAt(0)}
            </div>
            <span className={`px-2 py-1 text-xs rounded-full uppercase font-bold tracking-wide ${
                u.role === 'admin' ? 'bg-purple-50 text-purple-700' : 
                u.role === 'head' ? 'bg-orange-50 text-orange-700' : 
                'bg-blue-50 text-blue-700'
            }`}>
              {u.role === 'head' ? 'Kepala' : u.role}
            </span>
          </div>
          <h3 className="font-bold text-gray-900">{u.name}</h3>
          <p className="text-sm text-gray-500 mb-2">{u.jabatan}</p>
          <div className="text-xs bg-gray-100 inline-block px-2 py-1 rounded text-gray-500 font-mono mb-4">
            User: {u.username}
          </div>
          <div className="flex gap-2 border-t border-gray-100 pt-3">
            <button className="flex-1 text-sm text-gray-600 hover:text-emerald-600 font-medium">Edit</button>
            <div className="w-px bg-gray-200"></div>
            <button className="flex-1 text-sm text-red-400 hover:text-red-600 font-medium">Reset Pass</button>
          </div>
        </Card>
      ))}
    </div>
  </div>
);
