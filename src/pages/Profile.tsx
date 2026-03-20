import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { db, auth } from '../firebase';
import { doc, getDoc, collection, query, where, orderBy, onSnapshot, limit } from 'firebase/firestore';
import { UserStats, Submission, getRatingTier } from '../types';
import { handleFirestoreError, OperationType } from '../utils/firebaseErrors';
import { formatDistanceToNow } from 'date-fns';
import { CheckCircle2, XCircle, Clock, Database, User as UserIcon, Trophy, Star, History, Calendar } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Profile() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const [stats, setStats] = useState<UserStats | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;

    // Fetch user stats
    const statsUnsubscribe = onSnapshot(doc(db, 'userStats', userId), (s) => {
      if (s.exists()) {
        setStats(s.data() as UserStats);
      }
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `userStats/${userId}`);
      setLoading(false);
    });

    // Fetch user submissions
    const q = query(
      collection(db, 'submissions'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(20)
    );
    const subsUnsubscribe = onSnapshot(q, (snapshot) => {
      setSubmissions(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Submission)));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'submissions');
    });

    return () => {
      statsUnsubscribe();
      subsUnsubscribe();
    };
  }, [userId]);

  if (loading) return (
    <div className="flex items-center justify-center h-[calc(100vh-64px)]">
      <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!stats) return (
    <div className="max-w-4xl mx-auto px-4 py-20 text-center">
      <UserIcon className="w-16 h-16 text-slate-300 mx-auto mb-4" />
      <h2 className="text-2xl font-bold text-slate-900 mb-2">User not found</h2>
      <p className="text-slate-500 mb-6">This user hasn't started their journey yet.</p>
      <button onClick={() => navigate('/')} className="text-emerald-600 font-bold hover:underline">Back to archive</button>
    </div>
  );

  const tier = getRatingTier(stats.rating || 0);

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Profile Header */}
      <div className="bg-white border border-emerald-100 rounded-3xl p-8 mb-8 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-50 rounded-full -mr-32 -mt-32 opacity-50" />
        
        <div className="relative flex flex-col md:flex-row items-center gap-8">
          <div className="relative">
            {stats.photoURL ? (
              <img src={stats.photoURL} alt={stats.displayName} className="w-32 h-32 rounded-3xl border-4 border-emerald-50 shadow-lg" referrerPolicy="no-referrer" />
            ) : (
              <div className="w-32 h-32 rounded-3xl bg-emerald-600 flex items-center justify-center text-4xl font-bold text-white shadow-lg">
                {stats.displayName[0].toUpperCase()}
              </div>
            )}
            <div className={`absolute -bottom-3 -right-3 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest shadow-lg ${tier.bg} ${tier.color} border border-white`}>
              {tier.label}
            </div>
          </div>

          <div className="text-center md:text-left flex-1">
            <h1 className="text-4xl font-display font-bold text-slate-900 mb-2">{stats.displayName}</h1>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-slate-500 text-sm">
              <div className="flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-emerald-500" />
                <span className="font-bold text-emerald-600">{stats.rating || 0}</span> Rating
              </div>
              <div className="flex items-center gap-1.5">
                <Star className="w-4 h-4 text-amber-500" />
                <span className="font-bold text-slate-900">{stats.totalPoints}</span> Points
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span className="font-bold text-slate-900">{stats.solvedCount}</span> Solved
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Stats Sidebar */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white border border-emerald-100 rounded-2xl p-6 shadow-sm">
            <h3 className="text-sm font-mono uppercase tracking-widest text-slate-400 mb-4 flex items-center gap-2">
              <Star className="w-4 h-4" />
              Achievements
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-emerald-50 rounded-xl border border-emerald-100">
                <span className="text-sm text-slate-600">Solved Problems</span>
                <span className="font-bold text-slate-900">{stats.solvedCount}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-emerald-50 rounded-xl border border-emerald-100">
                <span className="text-sm text-slate-600">Global Rank</span>
                <span className="font-bold text-slate-900">#--</span>
              </div>
            </div>
          </div>

          <div className="bg-white border border-emerald-100 rounded-2xl p-6 shadow-sm">
            <h3 className="text-sm font-mono uppercase tracking-widest text-slate-400 mb-4 flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Activity
            </h3>
            <p className="text-xs text-slate-400 text-center py-4">Activity heatmap coming soon...</p>
          </div>
        </div>

        {/* Submissions History */}
        <div className="lg:col-span-2">
          <div className="bg-white border border-emerald-100 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-emerald-50 flex items-center justify-between">
              <h3 className="text-sm font-mono uppercase tracking-widest text-slate-400 flex items-center gap-2">
                <History className="w-4 h-4" />
                Recent Submissions
              </h3>
            </div>
            
            <div className="divide-y divide-emerald-50">
              {submissions.map((sub, idx) => (
                <motion.div
                  key={sub.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="p-6 hover:bg-emerald-50/30 transition-colors flex items-center justify-between group"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                        sub.status === 'Accepted' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                      }`}>
                        {sub.status}
                      </span>
                      <h4 className="font-semibold text-slate-900 group-hover:text-emerald-600 transition-colors">
                        {sub.problemTitle}
                      </h4>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-slate-400">
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {sub.time}s
                      </div>
                      <div className="flex items-center gap-1">
                        <Database className="w-3 h-3" />
                        {Math.round(sub.memory)} KB
                      </div>
                      <div className="flex items-center gap-1">
                        {sub.createdAt ? formatDistanceToNow(sub.createdAt.toDate(), { addSuffix: true }) : 'Just now'}
                      </div>
                    </div>
                  </div>
                  <button 
                    onClick={() => navigate(`/problem/${sub.problemId}`)}
                    className="p-2 text-slate-300 hover:text-emerald-500 hover:bg-emerald-50 rounded-lg transition-all"
                  >
                    <Star className="w-4 h-4" />
                  </button>
                </motion.div>
              ))}

              {submissions.length === 0 && (
                <div className="text-center py-20 text-slate-400">
                  No submissions yet.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
