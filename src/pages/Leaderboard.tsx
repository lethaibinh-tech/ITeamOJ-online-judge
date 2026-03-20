import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { UserStats } from '../types';
import { handleFirestoreError, OperationType } from '../utils/firebaseErrors';
import { Trophy, Medal, Star, Hash } from 'lucide-react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';

export default function Leaderboard() {
  const [stats, setStats] = useState<UserStats[]>([]);

  useEffect(() => {
    const q = query(collection(db, 'userStats'), orderBy('solvedCount', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setStats(snapshot.docs.map(doc => doc.data() as UserStats));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'userStats');
    });
    return () => unsubscribe();
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="text-center mb-12">
        <div className="inline-flex p-4 bg-emerald-600/10 rounded-3xl mb-6 shadow-xl shadow-emerald-600/5">
          <Trophy className="w-12 h-12 text-emerald-600" />
        </div>
        <h1 className="text-5xl font-display font-bold text-slate-900 mb-3">Global Rankings</h1>
        <p className="text-slate-500 text-lg">The best minds in competitive programming.</p>
      </div>

      <div className="bg-white border border-emerald-100 rounded-3xl overflow-hidden shadow-sm">
        <div className="grid grid-cols-12 gap-4 px-8 py-4 border-b border-emerald-50 text-xs font-mono uppercase tracking-widest text-slate-400">
          <div className="col-span-1">#</div>
          <div className="col-span-7">User</div>
          <div className="col-span-2 text-right">Solved</div>
          <div className="col-span-2 text-right">Points</div>
        </div>

        <div className="divide-y divide-emerald-50">
          {stats.map((user, idx) => (
            <motion.div
              key={user.userId}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="grid grid-cols-12 gap-4 px-8 py-5 items-center hover:bg-emerald-50/50 transition-colors"
            >
              <div className="col-span-1 font-mono text-lg">
                {idx === 0 ? <Medal className="w-6 h-6 text-yellow-500" /> :
                 idx === 1 ? <Medal className="w-6 h-6 text-slate-400" /> :
                 idx === 2 ? <Medal className="w-6 h-6 text-amber-600" /> :
                 <span className="text-slate-400 ml-1">{idx + 1}</span>}
              </div>
              
              <div className="col-span-7 flex items-center gap-3">
                <Link to={`/profile/${user.userId}`} className="flex items-center gap-3 group">
                  <div className="w-10 h-10 bg-emerald-600/10 rounded-full flex items-center justify-center text-emerald-600 font-bold group-hover:bg-emerald-600 group-hover:text-white transition-all">
                    {user.displayName[0].toUpperCase()}
                  </div>
                  <div className="font-semibold text-slate-900 group-hover:text-emerald-700 transition-colors">{user.displayName}</div>
                </Link>
              </div>

              <div className="col-span-2 text-right">
                <div className="text-lg font-mono text-slate-900">{user.solvedCount}</div>
              </div>

              <div className="col-span-2 text-right">
                <div className="text-lg font-mono text-emerald-600 font-bold">{user.totalPoints}</div>
              </div>
            </motion.div>
          ))}

          {stats.length === 0 && (
            <div className="text-center py-20 text-slate-400">
              The leaderboard is currently empty. Start solving to appear here!
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
