/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Newspaper, 
  Sword, 
  Users, 
  Settings, 
  Search, 
  Bell, 
  Trophy, 
  Zap, 
  Shield, 
  Target,
  ChevronRight,
  Menu,
  X,
  LogIn,
  LogOut,
  UserPlus,
  Mail,
  Lock,
  User,
  MessageSquare,
  Send,
  ImagePlus,
  FileText,
  Camera,
  Heart,
  Trash2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';
import { NEWS, WEAPONS, CHARACTERS } from './constants';
import { NewsItem, Weapon, Character } from './types';

// Firebase Imports
import { 
  signInWithPopup, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  onAuthStateChanged, 
  signOut,
  User as FirebaseUser
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  onSnapshot,
  collection,
  getDocs,
  updateDoc,
  query,
  where,
  addDoc,
  orderBy,
  limit,
  deleteDoc
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { auth, db, storage, googleProvider } from './firebase';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);
  const [weapon1, setWeapon1] = useState<Weapon | null>(WEAPONS[0]);
  const [weapon2, setWeapon2] = useState<Weapon | null>(WEAPONS[1]);

  // Auth State
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userData, setUserData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  
  // Admin State
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const isAdmin = user?.email === 'valdirezreis911@gmail.com';

  // Chat State
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const chatEndRef = React.useRef<HTMLDivElement>(null);

  // Posts State
  const [posts, setPosts] = useState<any[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [postCaption, setPostCaption] = useState('');
  const [postImage, setPostImage] = useState<File | null>(null);

  // Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [ffName, setFfName] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        // Listen to user data in Firestore
        const userDocRef = doc(db, 'users', currentUser.uid);
        const unsubDoc = onSnapshot(userDocRef, (docSnap) => {
          if (docSnap.exists()) {
            setUserData(docSnap.data());
          } else {
            setUserData(null);
          }
          setLoading(false);
        }, (err) => {
          console.error("Firestore Error:", err);
          setLoading(false);
        });
        return () => unsubDoc();
      } else {
        setUserData(null);
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  // Listen to chat messages
  useEffect(() => {
    if (user && activeTab === 'chat') {
      const q = query(
        collection(db, 'messages'),
        orderBy('createdAt', 'asc'),
        limit(50)
      );
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setMessages(msgs);
        setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
      });
      return () => unsubscribe();
    }
  }, [user, activeTab]);

  // Listen to posts
  useEffect(() => {
    if (user && activeTab === 'gallery') {
      const q = query(
        collection(db, 'posts'),
        orderBy('createdAt', 'desc'),
        limit(20)
      );
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const psts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setPosts(psts);
      });
      return () => unsubscribe();
    }
  }, [user, activeTab]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user || !userData) return;

    try {
      await addDoc(collection(db, 'messages'), {
        uid: user.uid,
        ffName: userData.ffName,
        text: newMessage.trim(),
        createdAt: new Date().toISOString()
      });
      setNewMessage('');
    } catch (err) {
      console.error("Error sending message:", err);
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postImage || !user || !userData) return;

    setIsUploading(true);
    try {
      // Upload image to storage
      const storageRef = ref(storage, `posts/${user.uid}_${Date.now()}`);
      await uploadBytes(storageRef, postImage);
      const imageUrl = await getDownloadURL(storageRef);

      // Save post to firestore
      await addDoc(collection(db, 'posts'), {
        uid: user.uid,
        ffName: userData.ffName,
        imageUrl,
        caption: postCaption.trim(),
        createdAt: new Date().toISOString(),
        likes: 0
      });

      setPostCaption('');
      setPostImage(null);
      setIsUploading(false);
    } catch (err) {
      console.error("Error creating post:", err);
      setIsUploading(false);
    }
  };

  const handleDeletePost = async (postId: string) => {
    try {
      await deleteDoc(doc(db, 'posts', postId));
    } catch (err) {
      console.error("Error deleting post:", err);
    }
  };

  const handleDeleteMessage = async (msgId: string) => {
    if (!isAdmin) return;
    try {
      await deleteDoc(doc(db, 'messages', msgId));
    } catch (err) {
      console.error("Error deleting message:", err);
    }
  };

  // Fetch all users for admin
  useEffect(() => {
    if (isAdmin && activeTab === 'admin') {
      const fetchUsers = async () => {
        try {
          const querySnapshot = await getDocs(collection(db, 'users'));
          const users = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setAllUsers(users);
        } catch (err) {
          console.error("Error fetching users:", err);
        }
      };
      fetchUsers();
    }
  }, [isAdmin, activeTab]);

  const handleBanUser = async (userId: string, currentStatus: boolean) => {
    try {
      await updateDoc(doc(db, 'users', userId), {
        isBanned: !currentStatus
      });
      // Update local state
      setAllUsers(prev => prev.map(u => u.id === userId ? { ...u, isBanned: !currentStatus } : u));
    } catch (err) {
      console.error("Error banning user:", err);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      setError('');
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      
      // Check if user exists in Firestore
      const userDocRef = doc(db, 'users', user.uid);
      const userDoc = await getDoc(userDocRef);
      
      if (!userDoc.exists()) {
        // If new user via Google, we might need a default FF Name or ask for it
        // For now, use display name or part of email
        await setDoc(userDocRef, {
          uid: user.uid,
          email: user.email,
          ffName: user.displayName || user.email?.split('@')[0] || 'Recruta',
          level: 1,
          rank: 'BRONZE I',
          createdAt: new Date().toISOString()
        });
      }
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      if (authMode === 'register') {
        if (!ffName) {
          setError('Nome do Free Fire é obrigatório');
          return;
        }
        const result = await createUserWithEmailAndPassword(auth, email, password);
        await setDoc(doc(db, 'users', result.user.uid), {
          uid: result.user.uid,
          email: result.user.email,
          ffName: ffName,
          level: 1,
          rank: 'BRONZE I',
          createdAt: new Date().toISOString()
        });
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleLogout = () => signOut(auth);

  if (loading) {
    return (
      <div className="h-screen bg-ff-dark flex items-center justify-center">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          className="w-12 h-12 border-4 border-ff-yellow border-t-transparent rounded-full"
        />
      </div>
    );
  }

  // Banned Check
  if (user && userData?.isBanned) {
    return (
      <div className="h-screen bg-ff-dark flex flex-col items-center justify-center p-6 text-center">
        <div className="w-20 h-20 bg-ff-red/20 rounded-full flex items-center justify-center mb-6">
          <Shield size={40} className="text-ff-red" />
        </div>
        <h1 className="text-3xl font-display font-bold text-ff-red mb-4 uppercase">CONTA BANIDA</h1>
        <p className="text-gray-400 max-w-md mb-8">
          Sua conta foi suspensa por violar os termos de uso do FF Elite Panel. Se você acredita que isso foi um erro, entre em contato com o suporte.
        </p>
        <button 
          onClick={handleLogout}
          className="px-8 py-3 bg-white/10 hover:bg-white/20 rounded-xl font-bold uppercase tracking-widest text-sm transition-all"
        >
          Sair da Conta
        </button>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-ff-dark flex items-center justify-center p-4">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center">
            <div className="w-16 h-16 bg-gradient-to-br from-ff-yellow to-ff-red rounded-2xl flex items-center justify-center shadow-lg shadow-ff-red/20 mx-auto mb-6">
              <Zap className="text-white fill-white" size={32} />
            </div>
            <h1 className="text-3xl font-display font-bold tracking-tight mb-2">FF ELITE PANEL</h1>
            <p className="text-gray-400">Entre para acessar seu arsenal e estatísticas</p>
          </div>

          <div className="glass-card p-8 space-y-6">
            <div className="flex bg-ff-dark p-1 rounded-xl">
              <button 
                onClick={() => setAuthMode('login')}
                className={cn(
                  "flex-1 py-2 rounded-lg text-sm font-bold transition-all",
                  authMode === 'login' ? "bg-ff-gray text-ff-yellow shadow-sm" : "text-gray-500"
                )}
              >
                Login
              </button>
              <button 
                onClick={() => setAuthMode('register')}
                className={cn(
                  "flex-1 py-2 rounded-lg text-sm font-bold transition-all",
                  authMode === 'register' ? "bg-ff-gray text-ff-yellow shadow-sm" : "text-gray-500"
                )}
              >
                Cadastro
              </button>
            </div>

            <form onSubmit={handleEmailAuth} className="space-y-4">
              {authMode === 'register' && (
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-500 uppercase">Nome do Free Fire</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                    <input 
                      type="text" 
                      value={ffName}
                      onChange={(e) => setFfName(e.target.value)}
                      placeholder="Seu Nick no Jogo" 
                      className="w-full bg-ff-dark border border-white/10 rounded-xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:border-ff-yellow/50 transition-colors"
                      required
                    />
                  </div>
                </div>
              )}
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-500 uppercase">E-mail</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                  <input 
                    type="email" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="exemplo@email.com" 
                    className="w-full bg-ff-dark border border-white/10 rounded-xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:border-ff-yellow/50 transition-colors"
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-500 uppercase">Senha</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                  <input 
                    type="password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••" 
                    className="w-full bg-ff-dark border border-white/10 rounded-xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:border-ff-yellow/50 transition-colors"
                    required
                  />
                </div>
              </div>

              {error && <p className="text-ff-red text-xs font-medium text-center">{error}</p>}

              <button 
                type="submit"
                className="w-full py-3 bg-ff-yellow text-ff-dark font-bold rounded-xl hover:bg-ff-yellow/80 transition-all uppercase tracking-widest text-sm"
              >
                {authMode === 'login' ? 'Entrar' : 'Criar Conta'}
              </button>
            </form>

            <div className="relative">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/10"></div></div>
              <div className="relative flex justify-center text-xs uppercase"><span className="bg-ff-gray px-2 text-gray-500">Ou continue com</span></div>
            </div>

            <button 
              onClick={handleGoogleLogin}
              className="w-full py-3 bg-white/5 border border-white/10 text-white font-bold rounded-xl hover:bg-white/10 transition-all flex items-center justify-center gap-3 text-sm"
            >
              <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5" />
              Google
            </button>
          </div>
        </div>
      </div>
    );
  }

  const sidebarItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'news', label: 'Notícias', icon: Newspaper },
    { id: 'chat', label: 'Chat Global', icon: MessageSquare },
    { id: 'gallery', label: 'Galeria Elite', icon: Camera },
    { id: 'weapons', label: 'Armas', icon: Sword },
    { id: 'characters', label: 'Personagens', icon: Users },
    { id: 'guide', label: 'Guia de Uso', icon: Shield },
    { id: 'rules', label: 'Regras', icon: FileText },
    ...(isAdmin ? [{ id: 'admin', label: 'Painel Admin', icon: Shield }] : []),
  ];

  return (
    <div className="flex h-screen bg-ff-dark overflow-hidden">
      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 bg-ff-gray border-r border-white/10 transition-transform duration-300 lg:relative lg:translate-x-0",
        isSidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="p-6">
          <div className="flex items-center gap-3 mb-10">
            <div className="w-10 h-10 bg-gradient-to-br from-ff-yellow to-ff-red rounded-lg flex items-center justify-center shadow-lg shadow-ff-red/20">
              <Zap className="text-white fill-white" size={24} />
            </div>
            <h1 className="text-xl font-display font-bold tracking-tight">FF ELITE</h1>
          </div>

          <nav className="space-y-2">
            {sidebarItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setIsSidebarOpen(false);
                }}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group",
                  activeTab === item.id 
                    ? "bg-gradient-to-r from-ff-yellow/10 to-ff-red/10 text-ff-yellow border border-ff-yellow/20" 
                    : "text-gray-400 hover:text-white hover:bg-white/5"
                )}
              >
                <item.icon size={20} className={cn(
                  "transition-colors",
                  activeTab === item.id ? "text-ff-yellow" : "group-hover:text-white"
                )} />
                <span className="font-medium">{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="absolute bottom-0 left-0 right-0 p-6">
          <div className="glass-card p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-ff-yellow/20 border border-ff-yellow/40 flex items-center justify-center overflow-hidden">
              <img src={user.photoURL || `https://picsum.photos/seed/${user.uid}/100`} alt="Avatar" referrerPolicy="no-referrer" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold truncate">{userData?.ffName || 'Recruta'}</p>
              <p className="text-xs text-gray-500 truncate">Nível {userData?.level || 1}</p>
            </div>
            <button onClick={handleLogout} className="p-2 hover:bg-white/5 rounded-lg text-gray-500 hover:text-ff-red transition-colors">
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className="h-20 border-b border-white/10 flex items-center justify-between px-6 bg-ff-dark/50 backdrop-blur-sm sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="p-2 hover:bg-white/5 rounded-lg lg:hidden"
            >
              <Menu size={24} />
            </button>
            <div className="relative hidden md:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
              <input 
                type="text" 
                placeholder="Buscar armas, jogadores..." 
                className="bg-ff-gray border border-white/10 rounded-full py-2 pl-10 pr-4 text-sm w-64 focus:outline-none focus:border-ff-yellow/50 transition-colors"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button 
              onClick={() => setActiveTab('settings')}
              className={cn(
                "p-2 rounded-full transition-all",
                activeTab === 'settings' ? "bg-ff-yellow/20 text-ff-yellow" : "hover:bg-white/5 text-gray-400"
              )}
            >
              <Settings size={20} />
            </button>
            <button className="p-2 hover:bg-white/5 rounded-full relative">
              <Bell size={20} className="text-gray-400" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-ff-red rounded-full border-2 border-ff-dark"></span>
            </button>
            <div className="h-8 w-px bg-white/10 mx-2"></div>
            <div className="flex items-center gap-2 bg-ff-yellow/10 px-3 py-1.5 rounded-full border border-ff-yellow/20">
              <Trophy size={16} className="text-ff-yellow" />
              <span className="text-xs font-bold text-ff-yellow uppercase">{userData?.rank || 'BRONZE I'}</span>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6">
          <AnimatePresence mode="wait">
            {activeTab === 'dashboard' && (
              <motion.div
                key="dashboard"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-8"
              >
                {/* Hero Stats */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { label: 'Taxa de HS', value: '45.2%', icon: Target, color: 'text-ff-red' },
                    { label: 'K/D Ratio', value: '3.85', icon: Zap, color: 'text-ff-yellow' },
                    { label: 'Vitórias', value: '128', icon: Trophy, color: 'text-blue-400' },
                    { label: 'Partidas', value: '1,240', icon: Shield, color: 'text-green-400' },
                  ].map((stat, i) => (
                    <div key={i} className="glass-card p-6 flex items-center justify-between">
                      <div>
                        <p className="text-gray-500 text-sm font-medium">{stat.label}</p>
                        <p className="text-2xl font-display font-bold mt-1">{stat.value}</p>
                      </div>
                      <div className={cn("p-3 rounded-xl bg-white/5", stat.color)}>
                        <stat.icon size={24} />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Recent News Preview */}
                  <div className="lg:col-span-2 space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-xl font-display font-bold">Últimas Notícias</h2>
                      <button onClick={() => setActiveTab('news')} className="text-ff-yellow text-sm font-medium hover:underline flex items-center gap-1">
                        Ver todas <ChevronRight size={16} />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {NEWS.slice(0, 2).map((item) => (
                        <div key={item.id} className="glass-card overflow-hidden group cursor-pointer">
                          <div className="h-40 overflow-hidden">
                            <img 
                              src={item.image} 
                              alt={item.title} 
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                              referrerPolicy="no-referrer"
                            />
                          </div>
                          <div className="p-4">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-ff-yellow bg-ff-yellow/10 px-2 py-1 rounded">
                              {item.category}
                            </span>
                            <h3 className="font-bold mt-2 line-clamp-1">{item.title}</h3>
                            <p className="text-xs text-gray-500 mt-1 line-clamp-2">{item.summary}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Top Weapons */}
                  <div className="space-y-4">
                    <h2 className="text-xl font-display font-bold">Meta Atual</h2>
                    <div className="glass-card p-4 space-y-4">
                      {WEAPONS.map((weapon) => (
                        <div key={weapon.id} className="flex items-center gap-4 p-2 hover:bg-white/5 rounded-lg transition-colors">
                          <div className="w-16 h-12 bg-ff-dark rounded flex items-center justify-center p-2">
                            <img src={weapon.image} alt={weapon.name} className="max-w-full max-h-full object-contain" referrerPolicy="no-referrer" />
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-bold">{weapon.name}</p>
                            <div className="w-full bg-ff-dark h-1.5 rounded-full mt-1 overflow-hidden">
                              <div 
                                className="bg-ff-yellow h-full rounded-full" 
                                style={{ width: `${(weapon.damage + weapon.rateOfFire) / 2}%` }}
                              ></div>
                            </div>
                          </div>
                          <span className="text-xs font-bold text-gray-500">{weapon.type}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'news' && (
              <motion.div
                key="news"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <h2 className="text-2xl font-display font-bold">Feed de Notícias</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {NEWS.map((item) => (
                    <div key={item.id} className="glass-card overflow-hidden group">
                      <div className="h-48 overflow-hidden relative">
                        <img 
                          src={item.image} 
                          alt={item.title} 
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute top-4 left-4">
                          <span className="bg-ff-red text-white text-[10px] font-bold px-2 py-1 rounded uppercase">
                            {item.category}
                          </span>
                        </div>
                      </div>
                      <div className="p-6">
                        <p className="text-xs text-gray-500 mb-2">{item.date}</p>
                        <h3 className="text-lg font-bold mb-3">{item.title}</h3>
                        <p className="text-sm text-gray-400 mb-4">{item.summary}</p>
                        <button className="text-ff-yellow font-bold text-sm flex items-center gap-2 hover:gap-3 transition-all">
                          Ler mais <ChevronRight size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {activeTab === 'chat' && (
              <motion.div
                key="chat"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="h-[calc(100vh-12rem)] flex flex-col"
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-display font-bold">Chat Global da Elite</h2>
                  <div className="bg-green-400/10 px-4 py-1.5 rounded-full border border-green-400/20 flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                    <span className="text-xs font-bold text-green-400 uppercase tracking-widest">Online</span>
                  </div>
                </div>

                <div className="flex-1 glass-card p-4 flex flex-col overflow-hidden">
                  <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-2 custom-scrollbar">
                    {messages.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-gray-500 space-y-2">
                        <MessageSquare size={48} className="opacity-20" />
                        <p className="text-sm">Nenhuma mensagem ainda. Comece a conversa!</p>
                      </div>
                    ) : (
                      messages.map((msg) => (
                        <div 
                          key={msg.id} 
                          className={cn(
                            "flex flex-col max-w-[80%]",
                            msg.uid === user?.uid ? "ml-auto items-end" : "items-start"
                          )}
                        >
                          <div className="flex items-center gap-2 mb-1">
                            <span className={cn(
                              "text-[10px] font-bold uppercase tracking-wider",
                              msg.uid === user?.uid ? "text-ff-yellow" : "text-gray-400"
                            )}>
                              {msg.ffName}
                            </span>
                            <span className="text-[8px] text-gray-600">
                              {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <div className={cn(
                            "px-4 py-2 rounded-2xl text-sm relative group",
                            msg.uid === user?.uid 
                              ? "bg-ff-yellow text-ff-dark rounded-tr-none" 
                              : "bg-white/5 text-white rounded-tl-none border border-white/10"
                          )}>
                            {msg.text}
                            {isAdmin && (
                              <button 
                                onClick={() => handleDeleteMessage(msg.id)}
                                className="absolute -top-2 -right-2 bg-ff-red text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                              >
                                <X size={10} />
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                    <div ref={chatEndRef} />
                  </div>

                  <form onSubmit={handleSendMessage} className="flex gap-2">
                    <input 
                      type="text"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder="Digite sua mensagem..."
                      className="flex-1 bg-ff-dark/50 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-ff-yellow transition-colors"
                    />
                    <button 
                      type="submit"
                      disabled={!newMessage.trim()}
                      className="bg-ff-yellow text-ff-dark p-3 rounded-xl hover:bg-ff-yellow/80 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Send size={20} />
                    </button>
                  </form>
                </div>
              </motion.div>
            )}

            {activeTab === 'gallery' && (
              <motion.div
                key="gallery"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-display font-bold">Galeria da Elite</h2>
                  <div className="bg-ff-yellow/10 px-4 py-1.5 rounded-full border border-ff-yellow/20 flex items-center gap-2 text-ff-yellow">
                    <Camera size={16} />
                    <span className="text-xs font-bold uppercase tracking-widest">Mural de Partidas</span>
                  </div>
                </div>

                {/* Upload Section */}
                <div className="glass-card p-6">
                  <form onSubmit={handleCreatePost} className="space-y-4">
                    <div className="flex flex-col md:flex-row gap-4">
                      <div className="flex-1 space-y-2">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">Legenda da Partida</label>
                        <input 
                          type="text"
                          value={postCaption}
                          onChange={(e) => setPostCaption(e.target.value)}
                          placeholder="Ex: Booyah na ranqueada! 4v1..."
                          className="w-full bg-ff-dark/50 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-ff-yellow transition-colors"
                        />
                      </div>
                      <div className="w-full md:w-64 space-y-2">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">Foto do Jogo</label>
                        <div className="relative">
                          <input 
                            type="file"
                            accept="image/*"
                            onChange={(e) => setPostImage(e.target.files?.[0] || null)}
                            className="hidden"
                            id="post-image-upload"
                          />
                          <label 
                            htmlFor="post-image-upload"
                            className="flex items-center justify-center gap-2 w-full bg-white/5 border border-dashed border-white/20 rounded-xl px-4 py-3 text-sm cursor-pointer hover:bg-white/10 transition-all"
                          >
                            {postImage ? (
                              <span className="text-ff-yellow font-bold truncate">{postImage.name}</span>
                            ) : (
                              <>
                                <ImagePlus size={18} className="text-gray-400" />
                                <span className="text-gray-400">Selecionar Foto</span>
                              </>
                            )}
                          </label>
                        </div>
                      </div>
                    </div>
                    <button 
                      type="submit"
                      disabled={!postImage || isUploading}
                      className="w-full bg-ff-yellow text-ff-dark py-3 rounded-xl font-bold uppercase tracking-widest text-sm hover:bg-ff-yellow/80 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {isUploading ? (
                        <>
                          <motion.div 
                            animate={{ rotate: 360 }}
                            transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                            className="w-4 h-4 border-2 border-ff-dark border-t-transparent rounded-full"
                          />
                          Publicando...
                        </>
                      ) : (
                        <>
                          <Send size={18} />
                          Publicar no Mural
                        </>
                      )}
                    </button>
                  </form>
                </div>

                {/* Posts Feed */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {posts.map((post) => (
                    <motion.div 
                      key={post.id}
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="glass-card overflow-hidden group"
                    >
                      <div className="relative aspect-video overflow-hidden">
                        <img 
                          src={post.imageUrl} 
                          alt={post.caption}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                          referrerPolicy="no-referrer"
                        />
                        {(isAdmin || post.uid === user?.uid) && (
                          <button 
                            onClick={() => handleDeletePost(post.id)}
                            className="absolute top-2 right-2 bg-ff-red text-white p-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                      <div className="p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-ff-yellow uppercase tracking-widest">{post.ffName}</span>
                          <span className="text-[8px] text-gray-500">{new Date(post.createdAt).toLocaleDateString()}</span>
                        </div>
                        <p className="text-sm text-gray-300 line-clamp-2">{post.caption}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}

            {activeTab === 'rules' && (
              <motion.div
                key="rules"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-8"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-display font-bold">Regras e Conduta</h2>
                  <div className="bg-ff-red/10 px-4 py-1.5 rounded-full border border-ff-red/20 flex items-center gap-2 text-ff-red">
                    <Shield size={16} />
                    <span className="text-xs font-bold uppercase tracking-widest">Fair Play</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* App Rules */}
                  <div className="space-y-6">
                    <div className="flex items-center gap-3 text-ff-yellow">
                      <FileText size={24} />
                      <h3 className="text-xl font-display font-bold uppercase italic">Regras do App</h3>
                    </div>
                    <div className="glass-card p-6 space-y-4">
                      {[
                        { title: "Respeito Mútuo", desc: "Não toleramos toxicidade, racismo ou qualquer tipo de preconceito no chat ou galeria." },
                        { title: "Conteúdo Apropriado", desc: "Publique apenas fotos relacionadas ao Free Fire. Conteúdo impróprio resultará em banimento." },
                        { title: "Sem Spam", desc: "Evite enviar mensagens repetitivas ou links suspeitos no chat global." },
                        { title: "Identidade Real", desc: "Use seu Nick real do Free Fire para facilitar a identificação pela comunidade." }
                      ].map((rule, i) => (
                        <div key={i} className="flex gap-4">
                          <div className="w-6 h-6 rounded-full bg-ff-yellow/20 flex items-center justify-center text-ff-yellow text-xs font-bold shrink-0">
                            {i + 1}
                          </div>
                          <div>
                            <h4 className="font-bold text-sm text-white">{rule.title}</h4>
                            <p className="text-xs text-gray-400 leading-relaxed">{rule.desc}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Free Fire Rules */}
                  <div className="space-y-6">
                    <div className="flex items-center gap-3 text-ff-red">
                      <Target size={24} />
                      <h3 className="text-xl font-display font-bold uppercase italic">Regras Free Fire</h3>
                    </div>
                    <div className="glass-card p-6 space-y-4">
                      {[
                        { title: "Uso de Hacks", desc: "O uso de programas de terceiros (hacks/scripts) é estritamente proibido e leva ao banimento permanente." },
                        { title: "Exploração de Bugs", desc: "Aproveitar-se de falhas do jogo para obter vantagem injusta é passível de punição pela Garena." },
                        { title: "Team-up", desc: "Fazer amizade com oponentes em modos solo para ganhar vantagem é considerado trapaça." },
                        { title: "Conduta em Partida", desc: "Mantenha o espírito esportivo. Abandono de partidas ranqueadas prejudica seu squad." }
                      ].map((rule, i) => (
                        <div key={i} className="flex gap-4">
                          <div className="w-6 h-6 rounded-full bg-ff-red/20 flex items-center justify-center text-ff-red text-xs font-bold shrink-0">
                            {i + 1}
                          </div>
                          <div>
                            <h4 className="font-bold text-sm text-white">{rule.title}</h4>
                            <p className="text-xs text-gray-400 leading-relaxed">{rule.desc}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="glass-card p-6 bg-ff-yellow/5 border-ff-yellow/20">
                  <p className="text-sm text-center text-gray-300">
                    Ao utilizar o <span className="text-ff-yellow font-bold">FF Elite Panel</span>, você concorda em seguir todas as diretrizes acima. O descumprimento resultará em suspensão imediata da conta pelo administrador.
                  </p>
                </div>
              </motion.div>
            )}

            {activeTab === 'weapons' && (
              <motion.div
                key="weapons"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="space-y-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <h2 className="text-2xl font-display font-bold">Arsenal</h2>
                  <div className="flex flex-wrap gap-2">
                    <button 
                      onClick={() => setIsCompareModalOpen(true)}
                      className="px-4 py-1.5 rounded-full text-xs font-bold bg-ff-yellow text-ff-dark hover:bg-ff-yellow/80 transition-colors flex items-center gap-2"
                    >
                      <Sword size={14} /> Comparar Armas
                    </button>
                    {['Todos', 'AR', 'SMG', 'Sniper'].map((cat) => (
                      <button key={cat} className="px-4 py-1.5 rounded-full text-xs font-bold bg-ff-gray border border-white/10 hover:border-ff-yellow/50 transition-colors">
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {WEAPONS.map((weapon) => (
                    <div key={weapon.id} className="glass-card p-6 flex flex-col md:flex-row gap-6">
                      <div className="w-full md:w-48 h-32 bg-ff-dark rounded-xl flex items-center justify-center p-4">
                        <img src={weapon.image} alt={weapon.name} className="max-w-full max-h-full object-contain" referrerPolicy="no-referrer" />
                      </div>
                      <div className="flex-1 space-y-4">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="text-xl font-bold">{weapon.name}</h3>
                            <span className="text-xs text-ff-yellow font-bold">{weapon.type}</span>
                          </div>
                          <div className="bg-white/5 px-3 py-1 rounded-lg text-xs font-mono">
                            ID: {weapon.id.toUpperCase()}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-x-6 gap-y-2">
                          {[
                            { label: 'Dano', value: weapon.damage },
                            { label: 'Cadência', value: weapon.rateOfFire },
                            { label: 'Alcance', value: weapon.range },
                            { label: 'Precisão', value: weapon.accuracy },
                          ].map((stat) => (
                            <div key={stat.label}>
                              <div className="flex justify-between text-[10px] font-bold text-gray-500 uppercase mb-1">
                                <span>{stat.label}</span>
                                <span>{stat.value}</span>
                              </div>
                              <div className="h-1 bg-ff-dark rounded-full overflow-hidden">
                                <div className="bg-ff-red h-full" style={{ width: `${stat.value}%` }}></div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {activeTab === 'characters' && (
              <motion.div
                key="characters"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6"
              >
                <h2 className="text-2xl font-display font-bold">Personagens</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {CHARACTERS.map((char) => (
                    <div key={char.id} className="glass-card group relative overflow-hidden h-[550px] flex flex-col">
                      <div className="relative h-2/3 overflow-hidden">
                        <img 
                          src={char.image} 
                          alt={char.name} 
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-ff-dark via-ff-dark/20 to-transparent"></div>
                        <div className="absolute bottom-0 left-0 right-0 p-6">
                          <h3 className="text-2xl font-display font-black italic tracking-tighter uppercase text-ff-yellow">{char.name}</h3>
                          <div className="mt-2 flex items-center gap-2">
                            <Zap size={16} className="text-ff-red" />
                            <span className="text-xs font-bold uppercase tracking-widest text-ff-red">{char.ability}</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex-1 p-6 bg-ff-gray flex flex-col justify-between">
                        <div className="space-y-4">
                          <p className="text-sm text-gray-300 leading-relaxed line-clamp-2">{char.description}</p>
                          
                          {/* Tips Section */}
                          <div className="bg-ff-dark/50 rounded-xl p-4 border border-white/5">
                            <h4 className="text-[10px] font-bold text-ff-yellow uppercase tracking-widest mb-2 flex items-center gap-1">
                              <Target size={12} /> Dicas de Uso
                            </h4>
                            <ul className="space-y-2">
                              {char.tips.map((tip, i) => (
                                <li key={i} className="text-[11px] text-gray-400 flex gap-2">
                                  <span className="text-ff-red">•</span>
                                  <span>{tip}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                        
                        <button className="mt-4 w-full py-2.5 bg-white/10 hover:bg-ff-yellow hover:text-ff-dark transition-all rounded-xl font-bold text-xs uppercase tracking-widest">
                          Ver Detalhes
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {activeTab === 'guide' && (
              <motion.div
                key="guide"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="max-w-4xl mx-auto space-y-8 pb-12"
              >
                <div className="text-center space-y-4">
                  <h2 className="text-3xl font-display font-extrabold ff-gradient-text">Guia do Recruta</h2>
                  <p className="text-gray-400">Domine todas as funcionalidades do FF Elite Panel e suba de patente.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {[
                    {
                      title: 'Dashboard de Elite',
                      description: 'Acompanhe suas estatísticas em tempo real. Monitore sua Taxa de HS e K/D para identificar pontos de melhoria no seu estilo de jogo.',
                      icon: LayoutDashboard,
                      color: 'text-ff-yellow'
                    },
                    {
                      title: 'Arsenal Estratégico',
                      description: 'Explore o arsenal completo. Use a ferramenta de comparação para decidir qual arma levar para o combate final.',
                      icon: Sword,
                      color: 'text-ff-red'
                    },
                    {
                      title: 'Central de Notícias',
                      description: 'Não perca nenhum evento ou atualização. Fique por dentro das mudanças nos mapas e novos passes de elite.',
                      icon: Newspaper,
                      color: 'text-blue-400'
                    },
                    {
                      title: 'Guia de Personagens',
                      description: 'Conheça as habilidades ativas e passivas de cada personagem para montar o combo perfeito para o seu squad.',
                      icon: Users,
                      color: 'text-green-400'
                    }
                  ].map((step, i) => (
                    <div key={i} className="glass-card p-6 space-y-4 hover:border-ff-yellow/30 transition-colors group">
                      <div className={cn("w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center mb-4", step.color)}>
                        <step.icon size={28} />
                      </div>
                      <h3 className="text-xl font-bold group-hover:text-ff-yellow transition-colors">{step.title}</h3>
                      <p className="text-sm text-gray-400 leading-relaxed">{step.description}</p>
                    </div>
                  ))}
                </div>

                <div className="glass-card p-8 bg-gradient-to-br from-ff-gray to-ff-dark border-ff-yellow/20">
                  <h3 className="text-xl font-display font-bold mb-6 flex items-center gap-2">
                    <Zap className="text-ff-yellow" size={20} /> Dicas Rápidas
                  </h3>
                  <ul className="space-y-4">
                    {[
                      'Clique em "Comparar Armas" na aba de Arsenal para ver as diferenças de dano e precisão.',
                      'Acompanhe a aba de Notícias diariamente para saber sobre códigos de recompensa (codiguins).',
                      'Personalize seu perfil nas Configurações para manter seu ID de jogo sempre à mão.',
                      'Use o modo escuro nativo do painel para economizar bateria e focar no que importa.'
                    ].map((tip, i) => (
                      <li key={i} className="flex gap-3 text-sm text-gray-300">
                        <div className="w-5 h-5 rounded-full bg-ff-yellow/20 flex-shrink-0 flex items-center justify-center text-[10px] font-bold text-ff-yellow">
                          {i + 1}
                        </div>
                        {tip}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="text-center">
                  <button 
                    onClick={() => setActiveTab('dashboard')}
                    className="px-8 py-3 bg-ff-yellow text-ff-dark font-bold rounded-xl hover:bg-ff-yellow/80 transition-all uppercase tracking-widest text-sm"
                  >
                    Entendido, vamos ao jogo!
                  </button>
                </div>
              </motion.div>
            )}

            {activeTab === 'admin' && isAdmin && (
              <motion.div
                key="admin"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-display font-bold">Painel de Controle Administrativo</h2>
                  <div className="bg-ff-red/10 px-4 py-1.5 rounded-full border border-ff-red/20 flex items-center gap-2">
                    <Shield size={16} className="text-ff-red" />
                    <span className="text-xs font-bold text-ff-red uppercase tracking-widest">Acesso Restrito</span>
                  </div>
                </div>

                <div className="glass-card overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-ff-dark/50 border-b border-white/10">
                        <tr>
                          <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-widest">Jogador</th>
                          <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-widest">E-mail</th>
                          <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-widest">Nível / Rank</th>
                          <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-widest text-center">Status</th>
                          <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-widest text-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {allUsers.map((u) => (
                          <tr key={u.id} className="hover:bg-white/5 transition-colors">
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-ff-yellow/20 flex items-center justify-center text-ff-yellow font-bold text-xs">
                                  {u.ffName?.charAt(0).toUpperCase()}
                                </div>
                                <span className="font-bold text-sm">{u.ffName}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-400">{u.email}</td>
                            <td className="px-6 py-4">
                              <div className="flex flex-col">
                                <span className="text-xs font-bold">Nível {u.level}</span>
                                <span className="text-[10px] text-ff-yellow font-bold uppercase">{u.rank}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-center">
                              {u.isBanned ? (
                                <span className="bg-ff-red/10 text-ff-red text-[10px] font-bold px-2 py-1 rounded uppercase border border-ff-red/20">Banido</span>
                              ) : (
                                <span className="bg-green-400/10 text-green-400 text-[10px] font-bold px-2 py-1 rounded uppercase border border-green-400/20">Ativo</span>
                              )}
                            </td>
                            <td className="px-6 py-4 text-right">
                              <button 
                                onClick={() => handleBanUser(u.id, u.isBanned)}
                                className={cn(
                                  "px-4 py-1.5 rounded-lg text-xs font-bold transition-all",
                                  u.isBanned 
                                    ? "bg-green-400 text-ff-dark hover:bg-green-400/80" 
                                    : "bg-ff-red text-white hover:bg-ff-red/80"
                                )}
                              >
                                {u.isBanned ? 'Desbanir' : 'Banir'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'settings' && (
              <motion.div
                key="settings"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="max-w-2xl mx-auto space-y-8"
              >
                <h2 className="text-2xl font-display font-bold">Configurações do Painel</h2>
                
                <div className="space-y-6">
                  <div className="glass-card p-6 space-y-6">
                    <h3 className="font-bold text-lg border-b border-white/10 pb-4">Perfil do Jogador</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-500 uppercase">Nickname</label>
                        <input type="text" defaultValue={userData?.ffName || 'ProPlayer_FF'} className="w-full bg-ff-dark border border-white/10 rounded-lg px-4 py-2 focus:border-ff-yellow/50 outline-none" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-500 uppercase">ID do Jogo</label>
                        <input type="text" defaultValue={user.uid.slice(0, 9)} className="w-full bg-ff-dark border border-white/10 rounded-lg px-4 py-2 focus:border-ff-yellow/50 outline-none" />
                      </div>
                    </div>
                  </div>

                  <div className="glass-card p-6 space-y-4">
                    <h3 className="font-bold text-lg border-b border-white/10 pb-4">Notificações</h3>
                    {[
                      'Novos Eventos',
                      'Atualizações de Jogo',
                      'Notícias de Esports',
                      'Alertas de Meta'
                    ].map((item) => (
                      <div key={item} className="flex items-center justify-between">
                        <span className="text-sm">{item}</span>
                        <div className="w-10 h-5 bg-ff-yellow rounded-full relative cursor-pointer">
                          <div className="absolute right-1 top-1 w-3 h-3 bg-white rounded-full"></div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <button className="w-full py-4 bg-gradient-to-r from-ff-yellow to-ff-red rounded-xl font-bold uppercase tracking-widest shadow-lg shadow-ff-red/20 hover:scale-[1.02] transition-transform">
                    Salvar Alterações
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Weapon Comparison Modal */}


      {/* Weapon Comparison Modal */}
      <AnimatePresence>
        {isCompareModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCompareModalOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-4xl bg-ff-gray border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-6 border-b border-white/10 flex items-center justify-between bg-ff-dark/50">
                <h2 className="text-xl font-display font-bold flex items-center gap-2">
                  <Sword className="text-ff-yellow" size={24} /> Comparação de Arsenal
                </h2>
                <button 
                  onClick={() => setIsCompareModalOpen(false)}
                  className="p-2 hover:bg-white/10 rounded-full transition-colors"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative">
                  {/* VS Badge */}
                  <div className="hidden md:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 bg-ff-red rounded-full items-center justify-center font-display font-black italic z-10 border-4 border-ff-gray shadow-lg shadow-ff-red/20">
                    VS
                  </div>

                  {/* Weapon 1 Selection */}
                  <div className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">Arma 1</label>
                      <select 
                        value={weapon1?.id} 
                        onChange={(e) => setWeapon1(WEAPONS.find(w => w.id === e.target.value) || null)}
                        className="w-full bg-ff-dark border border-white/10 rounded-xl px-4 py-3 focus:border-ff-yellow/50 outline-none appearance-none cursor-pointer"
                      >
                        {WEAPONS.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                      </select>
                    </div>
                    {weapon1 && (
                      <div className="glass-card p-6 space-y-6">
                        <div className="h-32 flex items-center justify-center">
                          <img src={weapon1.image} alt={weapon1.name} className="max-w-full max-h-full object-contain" referrerPolicy="no-referrer" />
                        </div>
                        <div className="text-center">
                          <h3 className="text-2xl font-display font-bold text-ff-yellow">{weapon1.name}</h3>
                          <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">{weapon1.type}</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Weapon 2 Selection */}
                  <div className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-widest">Arma 2</label>
                      <select 
                        value={weapon2?.id} 
                        onChange={(e) => setWeapon2(WEAPONS.find(w => w.id === e.target.value) || null)}
                        className="w-full bg-ff-dark border border-white/10 rounded-xl px-4 py-3 focus:border-ff-yellow/50 outline-none appearance-none cursor-pointer"
                      >
                        {WEAPONS.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                      </select>
                    </div>
                    {weapon2 && (
                      <div className="glass-card p-6 space-y-6">
                        <div className="h-32 flex items-center justify-center">
                          <img src={weapon2.image} alt={weapon2.name} className="max-w-full max-h-full object-contain" referrerPolicy="no-referrer" />
                        </div>
                        <div className="text-center">
                          <h3 className="text-2xl font-display font-bold text-ff-red">{weapon2.name}</h3>
                          <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">{weapon2.type}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Stats Comparison Table */}
                <div className="mt-10 space-y-4">
                  {[
                    { label: 'Dano', key: 'damage' },
                    { label: 'Cadência', key: 'rateOfFire' },
                    { label: 'Alcance', key: 'range' },
                    { label: 'Precisão', key: 'accuracy' },
                    { label: 'Veloc. Recarga', key: 'reloadSpeed' },
                    { label: 'Movimentação', key: 'movementSpeed' },
                  ].map((stat) => {
                    const val1 = weapon1 ? (weapon1 as any)[stat.key] : 0;
                    const val2 = weapon2 ? (weapon2 as any)[stat.key] : 0;
                    const diff = val1 - val2;

                    return (
                      <div key={stat.key} className="space-y-2">
                        <div className="flex justify-between items-center px-1">
                          <span className={cn("text-sm font-bold", diff > 0 ? "text-ff-yellow" : "text-gray-400")}>{val1}</span>
                          <span className="text-xs font-bold text-gray-500 uppercase tracking-tighter">{stat.label}</span>
                          <span className={cn("text-sm font-bold", diff < 0 ? "text-ff-red" : "text-gray-400")}>{val2}</span>
                        </div>
                        <div className="flex h-2 bg-ff-dark rounded-full overflow-hidden">
                          <div className="flex-1 flex justify-end">
                            <div 
                              className={cn("h-full rounded-l-full transition-all duration-500", diff > 0 ? "bg-ff-yellow" : "bg-white/10")} 
                              style={{ width: `${val1}%` }}
                            ></div>
                          </div>
                          <div className="w-px bg-white/20"></div>
                          <div className="flex-1">
                            <div 
                              className={cn("h-full rounded-r-full transition-all duration-500", diff < 0 ? "bg-ff-red" : "bg-white/10")} 
                              style={{ width: `${val2}%` }}
                            ></div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="p-6 bg-ff-dark/50 border-t border-white/10 flex justify-center">
                <p className="text-xs text-gray-500 italic">
                  * As estatísticas podem variar dependendo dos acessórios equipados.
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
