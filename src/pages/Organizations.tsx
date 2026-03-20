import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, doc, updateDoc, arrayUnion, getDoc, where, getDocs } from 'firebase/firestore';
import { Organization, UserStats } from '../types';
import { handleFirestoreError, OperationType } from '../utils/firebaseErrors';
import { Users, Plus, Search, Shield, ArrowRight, Loader2, X, Hash } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

export default function Organizations() {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [userStats, setUserStats] = useState<UserStats | null>(null);

  // Create form state
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Join form state
  const [inviteCode, setInviteCode] = useState('');
  const [joining, setJoining] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    const q = query(collection(db, 'organizations'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setOrganizations(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Organization)));
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'organizations');
      setLoading(false);
    });

    if (auth.currentUser) {
      getDoc(doc(db, 'userStats', auth.currentUser.uid)).then(s => {
        if (s.exists()) setUserStats(s.data() as UserStats);
      });
    }

    return () => unsubscribe();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    setSubmitting(true);

    try {
      const code = Math.random().toString(36).substring(2, 8).toUpperCase();
      const orgData: Omit<Organization, 'id'> = {
        name: newName,
        description: newDesc,
        ownerId: auth.currentUser.uid,
        ownerName: auth.currentUser.displayName || 'Anonymous',
        members: [auth.currentUser.uid],
        inviteCode: code,
        createdAt: serverTimestamp(),
        memberCount: 1
      };

      const docRef = await addDoc(collection(db, 'organizations'), orgData);
      
      // Update user stats
      await updateDoc(doc(db, 'userStats', auth.currentUser.uid), {
        organizationId: docRef.id,
        organizationName: newName
      });

      setShowCreateModal(false);
      setNewName('');
      setNewDesc('');
      navigate(`/organization/${docRef.id}`);
    } catch (error) {
      console.error(error);
      alert("Failed to create organization.");
    } finally {
      setSubmitting(false);
    }
  };

  // Join Logic
  const joinWithCode = async () => {
    if (!auth.currentUser || !inviteCode) return;
    setJoining(true);
    try {
      const q = query(collection(db, 'organizations'), where('inviteCode', '==', inviteCode.toUpperCase()));
      const s = await getDocs(q);
      
      if (s.empty) {
        alert("Invalid invite code.");
        setJoining(false);
        return;
      }
      
      const orgDoc = s.docs[0];
      const orgData = orgDoc.data() as Organization;

      if (orgData.members.includes(auth.currentUser!.uid)) {
        alert("You are already a member of this organization.");
        setJoining(false);
        return;
      }

      await updateDoc(doc(db, 'organizations', orgDoc.id), {
        members: arrayUnion(auth.currentUser!.uid),
        memberCount: (orgData.memberCount || 0) + 1
      });

      await updateDoc(doc(db, 'userStats', auth.currentUser!.uid), {
        organizationId: orgDoc.id,
        organizationName: orgData.name
      });

      setShowJoinModal(false);
      setInviteCode('');
      navigate(`/organization/${orgDoc.id}`);
    } catch (error) {
      console.error(error);
      alert("Error joining organization.");
    } finally {
      setJoining(false);
    }
  };

  const filteredOrgs = organizations.filter(org => 
    org.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    org.description.toLowerCase().includes(searchQuery.toLowerCase())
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
          <h1 className="text-4xl font-display font-bold text-slate-900 mb-2">Organizations</h1>
          <p className="text-slate-500">Join a school, class, or club to compete together.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowJoinModal(true)}
            className="flex items-center gap-2 bg-white border border-emerald-100 text-emerald-600 px-6 py-3 rounded-2xl font-bold hover:bg-emerald-50 transition-all shadow-sm"
          >
            <Hash className="w-5 h-5" />
            Join with Code
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 bg-emerald-600 text-white px-6 py-3 rounded-2xl font-bold hover:bg-emerald-500 transition-all shadow-lg shadow-emerald-600/20"
          >
            <Plus className="w-5 h-5" />
            Create Organization
          </button>
        </div>
      </div>

      <div className="relative mb-8">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        <input
          type="text"
          placeholder="Search organizations..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-white border border-emerald-100 rounded-2xl pl-12 pr-4 py-4 text-slate-900 focus:outline-none focus:border-emerald-500/50 shadow-sm"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredOrgs.map((org, idx) => (
          <motion.div
            key={org.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            className="group bg-white border border-emerald-100 rounded-3xl p-6 hover:shadow-xl hover:shadow-emerald-600/5 transition-all relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-50 rounded-full -mr-16 -mt-16 group-hover:scale-110 transition-transform" />
            
            <div className="relative">
              <div className="flex items-start justify-between mb-4">
                <div className="bg-emerald-100 p-3 rounded-2xl">
                  <Users className="w-6 h-6 text-emerald-600" />
                </div>
                {userStats?.organizationId === org.id && (
                  <span className="text-[10px] font-bold uppercase tracking-widest bg-emerald-600 text-white px-2 py-1 rounded-lg">Your Org</span>
                )}
              </div>

              <h3 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-emerald-600 transition-colors">{org.name}</h3>
              <p className="text-slate-500 text-sm mb-6 line-clamp-2">{org.description}</p>

              <div className="flex items-center justify-between pt-6 border-t border-emerald-50">
                <div className="flex items-center gap-4 text-xs text-slate-400 font-medium">
                  <div className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    {org.memberCount || 0} Members
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5" />
                    {org.ownerName}
                  </div>
                </div>
                <Link
                  to={`/organization/${org.id}`}
                  className="p-2 bg-emerald-50 text-emerald-600 rounded-xl group-hover:bg-emerald-600 group-hover:text-white transition-all"
                >
                  <ArrowRight className="w-5 h-5" />
                </Link>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Create Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowCreateModal(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-3xl p-8 shadow-2xl"
            >
              <button
                onClick={() => setShowCreateModal(false)}
                className="absolute top-6 right-6 text-slate-400 hover:text-slate-900 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>

              <h2 className="text-2xl font-bold text-slate-900 mb-2">Create Organization</h2>
              <p className="text-slate-500 mb-8">Start a new community for your peers.</p>

              <form onSubmit={handleCreate} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-mono uppercase tracking-widest text-slate-400">Organization Name</label>
                  <input
                    required
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full bg-emerald-50/50 border border-emerald-100 rounded-xl px-4 py-3 text-slate-900 focus:outline-none focus:border-emerald-500/50"
                    placeholder="e.g. High School of Science"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-mono uppercase tracking-widest text-slate-400">Description</label>
                  <textarea
                    required
                    rows={3}
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    className="w-full bg-emerald-50/50 border border-emerald-100 rounded-xl px-4 py-3 text-slate-900 focus:outline-none focus:border-emerald-500/50"
                    placeholder="Tell us about your organization..."
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-emerald-600 text-white py-4 rounded-xl font-bold hover:bg-emerald-500 transition-all shadow-lg shadow-emerald-600/20 disabled:opacity-50"
                >
                  {submitting ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : 'Create Organization'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Join Modal */}
      <AnimatePresence>
        {showJoinModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowJoinModal(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-3xl p-8 shadow-2xl"
            >
              <button
                onClick={() => setShowJoinModal(false)}
                className="absolute top-6 right-6 text-slate-400 hover:text-slate-900 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>

              <h2 className="text-2xl font-bold text-slate-900 mb-2">Join Organization</h2>
              <p className="text-slate-500 mb-8">Enter the 6-character invite code.</p>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-mono uppercase tracking-widest text-slate-400">Invite Code</label>
                  <input
                    type="text"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                    className="w-full bg-emerald-50/50 border border-emerald-100 rounded-xl px-4 py-4 text-center text-2xl font-bold tracking-[0.5em] text-slate-900 focus:outline-none focus:border-emerald-500/50"
                    placeholder="ABCDEF"
                    maxLength={6}
                  />
                </div>
                <button
                  onClick={joinWithCode}
                  disabled={joining || inviteCode.length < 6}
                  className="w-full bg-emerald-600 text-white py-4 rounded-xl font-bold hover:bg-emerald-500 transition-all shadow-lg shadow-emerald-600/20 disabled:opacity-50"
                >
                  {joining ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : 'Join Organization'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
