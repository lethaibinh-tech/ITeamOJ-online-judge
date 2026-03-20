import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { Problem } from '../types';
import { handleFirestoreError, OperationType } from '../utils/firebaseErrors';
import { Link } from 'react-router-dom';
import { Search, Filter, ChevronRight, Tag } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Problems() {
  const [problems, setProblems] = useState<Problem[]>([]);
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('All');

  useEffect(() => {
    const q = query(collection(db, 'problems'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setProblems(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Problem)));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'problems');
    });
    return () => unsubscribe();
  }, []);

  const filtered = problems.filter(p => {
    const matchesSearch = p.title.toLowerCase().includes(search.toLowerCase()) || 
                          p.tags.some(t => t.toLowerCase().includes(search.toLowerCase()));
    const matchesDifficulty = difficulty === 'All' || p.difficulty === difficulty;
    return matchesSearch && matchesDifficulty;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-4xl font-display font-bold text-slate-900 mb-2">Problem Archive</h1>
          <p className="text-slate-500">Challenge yourself with our curated list of problems.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search problems or tags..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-white border border-emerald-100 rounded-xl pl-10 pr-4 py-2 text-sm text-slate-900 focus:outline-none focus:border-emerald-500/50 w-64 shadow-sm"
            />
          </div>

          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="bg-white border border-emerald-100 rounded-xl px-4 py-2 text-sm text-slate-900 focus:outline-none focus:border-emerald-500/50 shadow-sm"
          >
            <option value="All">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4">
        {filtered.map((problem, idx) => (
          <motion.div
            key={problem.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
          >
            <Link
              to={`/problem/${problem.id}`}
              className="group block bg-white border border-emerald-100 hover:border-emerald-500/30 rounded-2xl p-6 transition-all shadow-sm hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                      problem.difficulty === 'Easy' ? 'bg-emerald-100 text-emerald-700' :
                      problem.difficulty === 'Medium' ? 'bg-amber-100 text-amber-700' :
                      'bg-rose-100 text-rose-700'
                    }`}>
                      {problem.difficulty}
                    </span>
                    <h2 className="text-xl font-semibold text-slate-900 group-hover:text-emerald-600 transition-colors">
                      {problem.title}
                    </h2>
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500">
                    <div className="flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-emerald-500" />
                      {problem.tags.join(', ')}
                    </div>
                    <span>Time: {problem.timeLimit}s</span>
                    <span>Memory: {Math.round(problem.memoryLimit / 1024)}MB</span>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right hidden sm:block">
                    <div className="text-xs text-slate-400 uppercase tracking-widest mb-1">Success Rate</div>
                    <div className="text-lg font-mono text-slate-900">78%</div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-emerald-500 transition-colors" />
                </div>
              </div>
            </Link>
          </motion.div>
        ))}

        {filtered.length === 0 && (
          <div className="text-center py-20 bg-white border border-dashed border-emerald-200 rounded-2xl">
            <p className="text-slate-400">No problems found matching your criteria.</p>
          </div>
        )}
      </div>
    </div>
  );
}
