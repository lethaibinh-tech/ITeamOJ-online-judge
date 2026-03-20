import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, query, orderBy, onSnapshot, where, doc } from 'firebase/firestore';
import { Contest, UserStats } from '../types';
import { handleFirestoreError, OperationType } from '../utils/firebaseErrors';
import { Trophy, Calendar, Clock, ArrowRight, Loader2, Search, Filter, Users } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

export default function Contests() {
  const [contests, setContests] = useState<Contest[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'Ongoing' | 'Upcoming' | 'Past'>('Ongoing');

  const [userStats, setUserStats] = useState<UserStats | null>(null);

  const navigate = useNavigate();

  useEffect(() => {
    // Fetch user stats to know their organization
    if (auth.currentUser) {
      const unsubUser = onSnapshot(doc(db, 'userStats', auth.currentUser.uid), (s) => {
        if (s.exists()) setUserStats(s.data() as UserStats);
      }, (error) => {
        handleFirestoreError(error, OperationType.GET, `userStats/${auth.currentUser?.uid}`);
      });
      return () => unsubUser();
    }
  }, []);

  useEffect(() => {
    const q = query(collection(db, 'contests'), orderBy('startTime', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const now = new Date();
      const fetchedContests = snapshot.docs.map(doc => {
        const data = doc.data();
        const startTime = data.startTime?.toDate();
        const endTime = data.endTime?.toDate();
        let status: 'Upcoming' | 'Ongoing' | 'Past' = 'Upcoming';

        if (now < startTime) status = 'Upcoming';
        else if (now >= startTime && now <= endTime) status = 'Ongoing';
        else status = 'Past';

        return { id: doc.id, ...data, status } as Contest;
      });
      setContests(fetchedContests);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'contests');
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const filteredContests = contests.filter(c => 
    (c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
     c.description.toLowerCase().includes(searchQuery.toLowerCase())) &&
    c.status === activeTab &&
    (!c.organizationId || c.organizationId === userStats?.organizationId) // Show public OR user's org contests
  );

  if (loading) return (
    <div className="flex items-center justify-center h-[calc(100vh-64px)]">
      <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <div>
          <h1 className="text-4xl font-display font-bold text-slate-900 mb-2">Contests</h1>
          <p className="text-slate-500">Test your skills in timed competitive programming challenges.</p>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-6 mb-8">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search contests..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border border-emerald-100 rounded-2xl pl-12 pr-4 py-4 text-slate-900 focus:outline-none focus:border-emerald-500/50 shadow-sm"
          />
        </div>
        <div className="flex bg-white border border-emerald-100 rounded-2xl p-1 shadow-sm">
          {(['Ongoing', 'Upcoming', 'Past'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-6 py-3 rounded-xl text-sm font-bold transition-all ${
                activeTab === tab 
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20' 
                  : 'text-slate-500 hover:text-emerald-600 hover:bg-emerald-50'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {filteredContests.map((contest, idx) => (
          <motion.div
            key={contest.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.05 }}
            className="group bg-white border border-emerald-100 rounded-3xl p-6 hover:shadow-xl hover:shadow-emerald-600/5 transition-all flex flex-col md:flex-row items-center gap-8"
          >
            <div className={`w-20 h-20 rounded-2xl flex items-center justify-center shrink-0 ${
              contest.status === 'Ongoing' ? 'bg-emerald-100 text-emerald-600' :
              contest.status === 'Upcoming' ? 'bg-blue-100 text-blue-600' :
              'bg-slate-100 text-slate-600'
            }`}>
              <Trophy className="w-10 h-10" />
            </div>

            <div className="flex-1 text-center md:text-left">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mb-2">
                <h3 className="text-2xl font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">{contest.title}</h3>
                {contest.status === 'Ongoing' && (
                  <span className="flex items-center gap-1.5 bg-emerald-100 text-emerald-700 text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded-lg">
                    <span className="w-1.5 h-1.5 bg-emerald-600 rounded-full animate-pulse" />
                    Live
                  </span>
                )}
                {contest.organizationName && (
                  <span className="flex items-center gap-1.5 bg-blue-50 text-blue-600 text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded-lg">
                    <Users className="w-3 h-3" />
                    {contest.organizationName}
                  </span>
                )}
              </div>
              <p className="text-slate-500 text-sm mb-4 line-clamp-1">{contest.description}</p>
              
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-6 text-xs text-slate-400 font-medium">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  {contest.startTime?.toDate().toLocaleDateString()}
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  {Math.round((contest.endTime?.toDate().getTime() - contest.startTime?.toDate().getTime()) / 3600000)} Hours
                </div>
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4" />
                  {contest.problems.length} Problems
                </div>
              </div>
            </div>

            <Link
              to={`/contest/${contest.id}`}
              className="w-full md:w-auto flex items-center justify-center gap-2 bg-emerald-50 text-emerald-600 px-8 py-4 rounded-2xl font-bold group-hover:bg-emerald-600 group-hover:text-white transition-all shadow-sm"
            >
              View Contest
              <ArrowRight className="w-5 h-5" />
            </Link>
          </motion.div>
        ))}

        {filteredContests.length === 0 && (
          <div className="text-center py-20 bg-white border border-emerald-100 rounded-3xl">
            <Trophy className="w-16 h-16 text-slate-200 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-slate-900 mb-2">No {activeTab.toLowerCase()} contests</h3>
            <p className="text-slate-500">Check back later for new challenges.</p>
          </div>
        )}
      </div>
    </div>
  );
}
