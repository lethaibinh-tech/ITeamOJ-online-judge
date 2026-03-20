import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Code2, List, History, Trophy, Settings, LayoutDashboard } from 'lucide-react';
import Auth from './Auth';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { auth, db } from '../firebase';
import { doc, getDoc } from 'firebase/firestore';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function Navbar() {
  const location = useLocation();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      if (user) {
        if (user.email === 'lethaibinh037@gmail.com' || user.email === 'admin@iteamoj.com') {
          setIsAdmin(true);
        } else {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          setIsAdmin(userDoc.exists() && userDoc.data().role === 'admin');
        }
      } else {
        setIsAdmin(false);
      }
    });
    return () => unsubscribe();
  }, []);

  const NAV_ITEMS = [
    { name: 'Problems', path: '/', icon: List },
    { name: 'Submissions', path: '/submissions', icon: History },
    { name: 'Leaderboard', path: '/leaderboard', icon: Trophy },
    { name: 'Organizations', path: '/organizations', icon: LayoutDashboard },
    { name: 'Contests', path: '/contests', icon: Trophy },
  ];

  return (
    <nav className="bg-white/80 backdrop-blur-md border-b border-emerald-100 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-10">
            <Link to="/" className="flex items-center gap-2 group">
              <div className="bg-emerald-600 p-1.5 rounded-xl group-hover:bg-emerald-500 transition-all shadow-lg shadow-emerald-600/20 group-hover:scale-110">
                <Code2 className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-display font-extrabold tracking-tight text-slate-900">ITeam<span className="text-emerald-600">OJ</span></span>
            </Link>

            <div className="hidden md:flex items-center gap-1">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all",
                    location.pathname === item.path
                      ? "bg-emerald-100 text-emerald-900 shadow-sm"
                      : "text-slate-600 hover:text-emerald-700 hover:bg-emerald-50"
                  )}
                >
                  <item.icon className="w-4 h-4" />
                  {item.name}
                </Link>
              ))}
              
              {isAdmin && (
                <Link
                  to="/admin"
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all",
                    location.pathname === '/admin'
                      ? "bg-emerald-600/10 text-emerald-700"
                      : "text-slate-500 hover:text-emerald-700 hover:bg-emerald-600/5"
                  )}
                >
                  <LayoutDashboard className="w-4 h-4" />
                  Dashboard
                </Link>
              )}
            </div>
          </div>

          <Auth />
        </div>
      </div>
    </nav>
  );
}
