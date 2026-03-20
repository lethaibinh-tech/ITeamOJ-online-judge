import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { db, auth } from '../firebase';
import { doc, getDoc, collection, query, where, onSnapshot, orderBy, limit } from 'firebase/firestore';
import { Contest, Problem, UserStats, getRatingTier } from '../types';
import { handleFirestoreError, OperationType } from '../utils/firebaseErrors';
import { Trophy, Calendar, Clock, ArrowRight, Loader2, ChevronLeft, List, Star, History, Users } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function ContestDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [contest, setContest] = useState<Contest | null>(null);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'Problems' | 'Leaderboard'>('Problems');
  const [timeLeft, setTimeLeft] = useState<string>('');

  useEffect(() => {
    if (!id) return;

    const contestUnsubscribe = onSnapshot(doc(db, 'contests', id), async (s) => {
      try {
        if (s.exists()) {
          const data = s.data() as Contest;
          setContest({ id: s.id, ...data });

          // Fetch problems
          const problemPromises = data.problems.map(pid => getDoc(doc(db, 'problems', pid)));
          const problemSnapshots = await Promise.all(problemPromises);
          setProblems(problemSnapshots.map(ps => ({ id: ps.id, ...ps.data() } as Problem)));
        } else {
          setContest(null);
        }
        setLoading(false);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `contests/${id}`);
        setLoading(false);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `contests/${id}`);
      setLoading(false);
    });

    return () => contestUnsubscribe();
  }, [id]);

  useEffect(() => {
    if (!contest) return;

    const timer = setInterval(() => {
      const now = new Date();
      const start = contest.startTime?.toDate();
      const end = contest.endTime?.toDate();

      if (now < start) {
        const diff = start.getTime() - now.getTime();
        setTimeLeft(`Starts in ${formatTime(diff)}`);
      } else if (now >= start && now <= end) {
        const diff = end.getTime() - now.getTime();
        setTimeLeft(`Ends in ${formatTime(diff)}`);
      } else {
        setTimeLeft('Contest Ended');
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [contest]);

  const formatTime = (ms: number) => {
    const hours = Math.floor(ms / 3600000);
    const minutes = Math.floor((ms % 3600000) / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    return `${hours}h ${minutes}m ${seconds}s`;
  };

  if (loading) return (
    <div className="flex items-center justify-center h-[calc(100vh-64px)]">
      <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
    </div>
  );

  if (!contest) return (
    <div className="max-w-4xl mx-auto px-4 py-20 text-center">
      <Trophy className="w-16 h-16 text-slate-300 mx-auto mb-4" />
      <h2 className="text-2xl font-bold text-slate-900 mb-2">Contest not found</h2>
      <button onClick={() => navigate('/contests')} className="text-emerald-600 font-bold hover:underline">Back to contests</button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex items-center gap-2 text-slate-400 mb-8 hover:text-emerald-600 transition-colors cursor-pointer" onClick={() => navigate('/contests')}>
        <ChevronLeft className="w-4 h-4" />
        <span className="text-sm font-medium">Back to contests</span>
      </div>

      <div className="bg-white border border-emerald-100 rounded-3xl p-8 mb-8 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-50 rounded-full -mr-32 -mt-32 opacity-50" />
        
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-emerald-100 p-3 rounded-2xl">
                <Trophy className="w-8 h-8 text-emerald-600" />
              </div>
              <div>
                <h1 className="text-3xl font-display font-bold text-slate-900">{contest.title}</h1>
                <p className="text-slate-500 text-sm">{contest.description}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-6 text-xs text-slate-400 font-medium">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                {contest.startTime?.toDate().toLocaleString()}
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4" />
                {timeLeft}
              </div>
              {contest.organizationId && (
                <Link to={`/organization/${contest.organizationId}`} className="flex items-center gap-2 hover:text-emerald-600 transition-colors">
                  <Users className="w-4 h-4" />
                  {contest.organizationName}
                </Link>
              )}
            </div>
          </div>

          <div className="flex bg-emerald-50 p-1 rounded-2xl">
            {(['Problems', 'Leaderboard'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-8 py-3 rounded-xl text-sm font-bold transition-all ${
                  activeTab === tab 
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20' 
                    : 'text-slate-500 hover:text-emerald-600 hover:bg-emerald-100'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'Problems' ? (
          <motion.div
            key="problems"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="grid grid-cols-1 gap-4"
          >
            {problems.map((problem, idx) => (
              <Link
                key={problem.id}
                to={`/problem/${problem.id}`}
                className="group bg-white border border-emerald-100 rounded-2xl p-6 hover:shadow-lg hover:shadow-emerald-600/5 transition-all flex items-center justify-between"
              >
                <div className="flex items-center gap-6">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-mono font-bold">
                    {String.fromCharCode(65 + idx)}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">{problem.title}</h3>
                    <div className="flex items-center gap-4 text-xs text-slate-400 mt-1">
                      <span className={`font-bold ${
                        problem.difficulty === 'Easy' ? 'text-emerald-500' :
                        problem.difficulty === 'Medium' ? 'text-amber-500' :
                        'text-rose-500'
                      }`}>{problem.difficulty}</span>
                      <span>{problem.points || 0} Points</span>
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-1 transition-all" />
              </Link>
            ))}
          </motion.div>
        ) : (
          <motion.div
            key="leaderboard"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-white border border-emerald-100 rounded-3xl overflow-hidden shadow-sm"
          >
            <div className="text-center py-20 text-slate-400">
              <History className="w-16 h-16 mx-auto mb-4 opacity-20" />
              <p className="font-medium">Contest leaderboard is calculated after each submission.</p>
              <p className="text-sm mt-2">Check the global leaderboard for overall rankings.</p>
              <Link to="/leaderboard" className="text-emerald-600 font-bold hover:underline mt-4 inline-block">Global Leaderboard</Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
