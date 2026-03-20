import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { Submission } from '../types';
import { handleFirestoreError, OperationType } from '../utils/firebaseErrors';
import { formatDistanceToNow } from 'date-fns';
import { CheckCircle2, XCircle, Clock, Database, User, Code } from 'lucide-react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';

export default function Submissions() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);

  useEffect(() => {
    const q = query(collection(db, 'submissions'), orderBy('createdAt', 'desc'), limit(50));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setSubmissions(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Submission)));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'submissions');
    });
    return () => unsubscribe();
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-4xl font-display font-bold text-slate-900 mb-2">Recent Submissions</h1>
        <p className="text-slate-500">Real-time feed of code submissions from around the world.</p>
      </div>

      <div className="overflow-x-auto bg-white border border-emerald-100 rounded-2xl shadow-sm">
        <table className="w-full border-collapse">
          <thead>
            <tr className="text-left border-b border-emerald-50 text-xs font-mono uppercase tracking-widest text-slate-400">
              <th className="px-6 py-4 font-medium">Status</th>
              <th className="px-6 py-4 font-medium">Problem</th>
              <th className="px-6 py-4 font-medium">User</th>
              <th className="px-6 py-4 font-medium">Language</th>
              <th className="px-6 py-4 font-medium">Time</th>
              <th className="px-6 py-4 font-medium">Memory</th>
              <th className="px-6 py-4 font-medium">When</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-emerald-50">
            {submissions.map((sub, idx) => (
              <motion.tr
                key={sub.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.02 }}
                className="group hover:bg-emerald-50/50 transition-colors"
              >
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    {sub.status === 'Accepted' ? (
                      <div className="flex items-center gap-1.5 text-emerald-600 font-bold text-sm">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Accepted</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 text-rose-600 font-bold text-sm">
                        <XCircle className="w-4 h-4" />
                        <span>{sub.status}</span>
                      </div>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm font-medium text-slate-900 group-hover:text-emerald-600 transition-colors">
                    {sub.problemTitle}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <Link to={`/profile/${sub.userId}`} className="flex items-center gap-2 text-sm text-slate-600 hover:text-emerald-600 transition-colors group">
                    <User className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-500 transition-colors" />
                    {sub.userName}
                  </Link>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2 text-xs font-mono text-slate-500">
                    <Code className="w-3.5 h-3.5" />
                    {sub.languageName}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-1.5 text-xs font-mono text-slate-400">
                    <Clock className="w-3.5 h-3.5" />
                    {sub.time}s
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-1.5 text-xs font-mono text-slate-400">
                    <Database className="w-3.5 h-3.5" />
                    {Math.round(sub.memory)} KB
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="text-xs text-slate-400">
                    {sub.createdAt ? formatDistanceToNow(sub.createdAt.toDate(), { addSuffix: true }) : 'Just now'}
                  </div>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
        
        {submissions.length === 0 && (
          <div className="text-center py-20 text-slate-400">
            No submissions yet. Be the first to solve a problem!
          </div>
        )}
      </div>
    </div>
  );
}
