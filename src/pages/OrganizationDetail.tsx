import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { db, auth } from '../firebase';
import { doc, getDoc, collection, query, where, onSnapshot, orderBy, limit, addDoc, serverTimestamp, getDocs } from 'firebase/firestore';
import { Organization, UserStats, getRatingTier, Contest, Problem } from '../types';
import { handleFirestoreError, OperationType } from '../utils/firebaseErrors';
import { Users, Shield, Trophy, Star, History, Loader2, ChevronLeft, Copy, Check, ArrowRight, Plus, Save, X, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function OrganizationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [org, setOrg] = useState<Organization | null>(null);
  const [members, setMembers] = useState<UserStats[]>([]);
  const [contests, setContests] = useState<Contest[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'Leaderboard' | 'Contests'>('Leaderboard');
  const [contestFilter, setContestFilter] = useState<'Ongoing' | 'Upcoming' | 'Past'>('Ongoing');
  const [copied, setCopied] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Contest form state
  const [contestTitle, setContestTitle] = useState('');
  const [contestDesc, setContestDesc] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [selectedProblems, setSelectedProblems] = useState<string[]>([]);
  const [allProblems, setAllProblems] = useState<Problem[]>([]);

  useEffect(() => {
    if (!id) return;
    
    // Fetch all problems for contest selection
    const fetchProblems = async () => {
      const problemsSnap = await getDocs(query(collection(db, 'problems'), orderBy('createdAt', 'desc')));
      setAllProblems(problemsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Problem)));
    };
    fetchProblems();

    // Fetch organization details
    const orgUnsubscribe = onSnapshot(doc(db, 'organizations', id), (s) => {
      if (s.exists()) {
        setOrg({ id: s.id, ...s.data() } as Organization);
      } else {
        setOrg(null);
      }
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `organizations/${id}`);
      setLoading(false);
    });

    // Fetch members' stats
    const qMembers = query(
      collection(db, 'userStats'),
      where('organizationId', '==', id),
      orderBy('rating', 'desc'),
      limit(50)
    );
    const membersUnsubscribe = onSnapshot(qMembers, (snapshot) => {
      setMembers(snapshot.docs.map(doc => ({ ...doc.data() } as UserStats)));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'userStats');
    });

    // Fetch organization contests
    const qContests = query(
      collection(db, 'contests'),
      where('organizationId', '==', id),
      orderBy('startTime', 'desc')
    );
    const contestsUnsubscribe = onSnapshot(qContests, (snapshot) => {
      const now = new Date();
      setContests(snapshot.docs.map(doc => {
        const data = doc.data();
        const startTime = data.startTime?.toDate();
        const endTime = data.endTime?.toDate();
        let status: 'Upcoming' | 'Ongoing' | 'Past' = 'Upcoming';
        if (now < startTime) status = 'Upcoming';
        else if (now >= startTime && now <= endTime) status = 'Ongoing';
        else status = 'Past';
        return { id: doc.id, ...data, status } as Contest;
      }));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'contests');
    });

    return () => {
      orgUnsubscribe();
      membersUnsubscribe();
      contestsUnsubscribe();
    };
  }, [id]);

  const copyInviteCode = () => {
    if (!org) return;
    navigator.clipboard.writeText(org.inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) return (
    <div className="flex items-center justify-center h-[calc(100vh-64px)]">
      <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
    </div>
  );

  if (!org) return (
    <div className="max-w-4xl mx-auto px-4 py-20 text-center">
      <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
      <h2 className="text-2xl font-bold text-slate-900 mb-2">Organization not found</h2>
      <button onClick={() => navigate('/organizations')} className="text-emerald-600 font-bold hover:underline">Back to organizations</button>
    </div>
  );

  const isOwner = auth.currentUser?.uid === org.ownerId;

  const handleCreateContest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOwner || !org) return;
    setSubmitting(true);

    try {
      const contestData: Omit<Contest, 'id'> = {
        title: contestTitle,
        description: contestDesc,
        startTime: new Date(startTime),
        endTime: new Date(endTime),
        problems: selectedProblems,
        organizationId: org.id,
        organizationName: org.name,
        authorId: auth.currentUser?.uid || '',
        authorName: auth.currentUser?.displayName || 'Owner',
        createdAt: serverTimestamp(),
        status: 'Upcoming'
      };

      await addDoc(collection(db, 'contests'), contestData);
      setShowCreateModal(false);
      // Reset form
      setContestTitle('');
      setContestDesc('');
      setStartTime('');
      setEndTime('');
      setSelectedProblems([]);
    } catch (error) {
      console.error(error);
      alert("Failed to create contest.");
    } finally {
      setSubmitting(false);
    }
  };

  const toggleProblemSelection = (pid: string) => {
    if (selectedProblems.includes(pid)) {
      setSelectedProblems(selectedProblems.filter(id => id !== pid));
    } else {
      setSelectedProblems([...selectedProblems, pid]);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex items-center gap-2 text-slate-400 mb-8 hover:text-emerald-600 transition-colors cursor-pointer" onClick={() => navigate('/organizations')}>
        <ChevronLeft className="w-4 h-4" />
        <span className="text-sm font-medium">Back to organizations</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Org Info */}
        <div className="lg:col-span-1 space-y-8">
          <div className="bg-white border border-emerald-100 rounded-3xl p-8 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-50 rounded-full -mr-16 -mt-16 opacity-50" />
            
            <div className="relative">
              <div className="bg-emerald-100 w-16 h-16 rounded-2xl flex items-center justify-center mb-6">
                <Users className="w-8 h-8 text-emerald-600" />
              </div>

              <h1 className="text-3xl font-display font-bold text-slate-900 mb-2">{org.name}</h1>
              <p className="text-slate-500 text-sm mb-8">{org.description}</p>

              <div className="space-y-4 pt-8 border-t border-emerald-50">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">Owner</span>
                  <span className="font-bold text-slate-900 flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-emerald-500" />
                    {org.ownerName}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">Members</span>
                  <span className="font-bold text-slate-900">{org.memberCount || 0}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">Created</span>
                  <span className="font-bold text-slate-900">
                    {org.createdAt?.toDate().toLocaleDateString() || 'Recently'}
                  </span>
                </div>
              </div>

              {isOwner && (
                <div className="mt-8 p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-600 mb-2">Invite Code</div>
                  <div className="flex items-center justify-between">
                    <span className="text-xl font-mono font-bold text-slate-900 tracking-wider">{org.inviteCode}</span>
                    <button
                      onClick={copyInviteCode}
                      className="p-2 hover:bg-emerald-100 rounded-lg transition-colors text-emerald-600"
                    >
                      {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Content Tabs */}
        <div className="lg:col-span-2">
          <div className="bg-white border border-emerald-100 rounded-3xl shadow-sm overflow-hidden">
            <div className="px-8 py-6 border-b border-emerald-50 flex items-center justify-between">
              <div className="flex bg-emerald-50 p-1 rounded-2xl">
                {(['Leaderboard', 'Contests'] as const).map((tab) => (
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
              {activeTab === 'Contests' && isOwner && (
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-xl text-sm font-bold transition-all shadow-lg shadow-emerald-600/20"
                >
                  <Plus className="w-4 h-4" />
                  Create Contest
                </button>
              )}
            </div>

            <AnimatePresence mode="wait">
              {activeTab === 'Leaderboard' ? (
                <motion.div
                  key="leaderboard"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="overflow-x-auto"
                >
                  <table className="w-full">
                    <thead>
                      <tr className="bg-emerald-50/50">
                        <th className="px-8 py-4 text-left text-[10px] font-bold uppercase tracking-widest text-slate-400">Rank</th>
                        <th className="px-8 py-4 text-left text-[10px] font-bold uppercase tracking-widest text-slate-400">User</th>
                        <th className="px-8 py-4 text-left text-[10px] font-bold uppercase tracking-widest text-slate-400">Rating</th>
                        <th className="px-8 py-4 text-left text-[10px] font-bold uppercase tracking-widest text-slate-400">Solved</th>
                        <th className="px-8 py-4 text-left text-[10px] font-bold uppercase tracking-widest text-slate-400">Points</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-emerald-50">
                      {members.map((member, idx) => {
                        const tier = getRatingTier(member.rating || 0);
                        return (
                          <motion.tr
                            key={member.userId}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: idx * 0.05 }}
                            className="group hover:bg-emerald-50/30 transition-colors cursor-pointer"
                            onClick={() => navigate(`/profile/${member.userId}`)}
                          >
                            <td className="px-8 py-4">
                              <div className="flex items-center gap-3">
                                <span className={`text-sm font-mono font-bold ${
                                  idx === 0 ? 'text-amber-500' :
                                  idx === 1 ? 'text-slate-400' :
                                  idx === 2 ? 'text-amber-700' :
                                  'text-slate-300'
                                }`}>
                                  #{idx + 1}
                                </span>
                              </div>
                            </td>
                            <td className="px-8 py-4">
                              <div className="flex items-center gap-3">
                                {member.photoURL ? (
                                  <img src={member.photoURL} alt={member.displayName} className="w-8 h-8 rounded-lg" />
                                ) : (
                                  <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-600 font-bold text-xs">
                                    {member.displayName[0].toUpperCase()}
                                  </div>
                                )}
                                <div>
                                  <div className="text-sm font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">{member.displayName}</div>
                                  <div className={`text-[10px] font-bold uppercase tracking-widest ${tier.color}`}>{tier.label}</div>
                                </div>
                              </div>
                            </td>
                            <td className="px-8 py-4">
                              <div className="flex items-center gap-1.5">
                                <Star className="w-3.5 h-3.5 text-emerald-500" />
                                <span className="text-sm font-bold text-slate-900">{member.rating || 0}</span>
                              </div>
                            </td>
                            <td className="px-8 py-4 text-sm text-slate-600">{member.solvedCount || 0}</td>
                            <td className="px-8 py-4 text-sm font-bold text-slate-900">{member.totalPoints || 0}</td>
                          </motion.tr>
                        );
                      })}
                    </tbody>
                  </table>
                  
                  {members.length === 0 && (
                    <div className="text-center py-20 text-slate-400">
                      No members yet.
                    </div>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="contests"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="p-8 space-y-4"
                >
                  <div className="flex bg-emerald-50 p-1 rounded-xl mb-6 w-fit">
                    {(['Ongoing', 'Upcoming', 'Past'] as const).map((status) => (
                      <button
                        key={status}
                        onClick={() => setContestFilter(status)}
                        className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                          contestFilter === status 
                            ? 'bg-emerald-600 text-white shadow-md' 
                            : 'text-slate-500 hover:text-emerald-600'
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>

                  {contests.filter(c => c.status === contestFilter).map((contest, idx) => (
                    <Link
                      key={contest.id}
                      to={`/contest/${contest.id}`}
                      className="flex items-center justify-between p-6 bg-emerald-50/50 border border-emerald-100 rounded-2xl group hover:bg-emerald-600 hover:border-emerald-600 transition-all"
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                          contest.status === 'Ongoing' ? 'bg-emerald-100 text-emerald-600' :
                          contest.status === 'Upcoming' ? 'bg-blue-100 text-blue-600' :
                          'bg-slate-100 text-slate-600'
                        } group-hover:bg-white/20 group-hover:text-white transition-colors`}>
                          <Trophy className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-900 group-hover:text-white transition-colors">{contest.title}</h3>
                          <div className="flex items-center gap-4 text-xs text-slate-400 group-hover:text-white/60 mt-1">
                            <span>{contest.startTime?.toDate().toLocaleDateString()}</span>
                            <span>{contest.problems.length} Problems</span>
                            {contest.status === 'Ongoing' && (
                              <span className="flex items-center gap-1 bg-emerald-600 text-white px-1.5 py-0.5 rounded-md text-[8px] font-bold uppercase">Live</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <ArrowRight className="w-5 h-5 text-slate-300 group-hover:text-white transition-colors" />
                    </Link>
                  ))}

                  {contests.filter(c => c.status === contestFilter).length === 0 && (
                    <div className="text-center py-20 text-slate-400">
                      No {contestFilter.toLowerCase()} contests found for this organization.
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Create Contest Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl"
            >
              <div className="p-8 border-b border-emerald-50 flex items-center justify-between sticky top-0 bg-white z-10">
                <h2 className="text-2xl font-display font-bold text-slate-900">Create Organization Contest</h2>
                <button onClick={() => setShowCreateModal(false)} className="p-2 hover:bg-emerald-50 rounded-xl transition-colors">
                  <X className="w-6 h-6 text-slate-400" />
                </button>
              </div>

              <form onSubmit={handleCreateContest} className="p-8 space-y-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs font-mono uppercase tracking-widest text-slate-400">Contest Title</label>
                    <input
                      required
                      type="text"
                      value={contestTitle}
                      onChange={(e) => setContestTitle(e.target.value)}
                      className="w-full bg-emerald-50/50 border border-emerald-100 rounded-xl px-4 py-3 text-slate-900 focus:outline-none focus:border-emerald-500"
                      placeholder="e.g. Internal Mock Test"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-mono uppercase tracking-widest text-slate-400">Description</label>
                    <textarea
                      required
                      rows={3}
                      value={contestDesc}
                      onChange={(e) => setContestDesc(e.target.value)}
                      className="w-full bg-emerald-50/50 border border-emerald-100 rounded-xl px-4 py-3 text-slate-900 focus:outline-none focus:border-emerald-500"
                      placeholder="Contest rules and info..."
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs font-mono uppercase tracking-widest text-slate-400">Start Time</label>
                      <input
                        required
                        type="datetime-local"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className="w-full bg-emerald-50/50 border border-emerald-100 rounded-xl px-4 py-3 text-slate-900 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-mono uppercase tracking-widest text-slate-400">End Time</label>
                      <input
                        required
                        type="datetime-local"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        className="w-full bg-emerald-50/50 border border-emerald-100 rounded-xl px-4 py-3 text-slate-900 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-slate-900">Select Problems</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-60 overflow-y-auto p-1">
                    {allProblems.map(p => (
                      <div
                        key={p.id}
                        onClick={() => toggleProblemSelection(p.id)}
                        className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                          selectedProblems.includes(p.id)
                            ? 'bg-emerald-100 border-emerald-500 text-emerald-900'
                            : 'bg-emerald-50/30 border-emerald-100 text-slate-600 hover:bg-emerald-50'
                        }`}
                      >
                        <div className="truncate">
                          <div className="font-bold text-xs truncate">{p.title}</div>
                          <div className="text-[10px] opacity-60">{p.difficulty}</div>
                        </div>
                        {selectedProblems.includes(p.id) && <Check className="w-4 h-4 text-emerald-600" />}
                      </div>
                    ))}
                  </div>
                  {selectedProblems.length === 0 && (
                    <div className="flex items-center gap-2 text-amber-600 bg-amber-50 p-3 rounded-xl text-xs">
                      <AlertCircle className="w-4 h-4" />
                      Select at least one problem.
                    </div>
                  )}
                </div>

                <div className="pt-4">
                  <button
                    type="submit"
                    disabled={submitting || selectedProblems.length === 0}
                    className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white px-8 py-4 rounded-2xl font-bold transition-all shadow-lg shadow-emerald-600/20"
                  >
                    {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                    Create Organization Contest
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
