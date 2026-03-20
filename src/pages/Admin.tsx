import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, addDoc, serverTimestamp, getDoc, doc, getDocs, query, orderBy } from 'firebase/firestore';
import { Problem, TestCase, Contest, Organization } from '../types';
import { Plus, Trash2, Save, Loader2, ShieldCheck, AlertCircle, Trophy, List, Calendar, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Admin() {
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState(false);
  const [checking, setChecking] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<'Problems' | 'Contests'>('Problems');

  // Problem form state
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [inputFormat, setInputFormat] = useState('');
  const [outputFormat, setOutputFormat] = useState('');
  const [constraints, setConstraints] = useState('');
  const [difficulty, setDifficulty] = useState<Problem['difficulty']>('Easy');
  const [timeLimit, setTimeLimit] = useState(1);
  const [memoryLimit, setMemoryLimit] = useState(256000);
  const [tags, setTags] = useState('');
  const [points, setPoints] = useState(100);
  const [testCases, setTestCases] = useState<TestCase[]>([{ input: '', output: '', isSample: true }]);

  // Contest form state
  const [contestTitle, setContestTitle] = useState('');
  const [contestDesc, setContestDesc] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [selectedProblems, setSelectedProblems] = useState<string[]>([]);
  const [allProblems, setAllProblems] = useState<Problem[]>([]);
  const [allOrganizations, setAllOrganizations] = useState<Organization[]>([]);
  const [selectedOrgId, setSelectedOrgId] = useState<string>('');

  useEffect(() => {
    const checkAdmin = async () => {
      if (!auth.currentUser) {
        setChecking(false);
        return;
      }
      if (auth.currentUser.email === 'lethaibinh037@gmail.com' || auth.currentUser.email === 'admin@iteamoj.com') {
        setIsAdmin(true);
      } else {
        const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
        if (userDoc.exists() && userDoc.data().role === 'admin') {
          setIsAdmin(true);
        }
      }
      
      // Fetch all problems for contest selection
      const problemsSnap = await getDocs(query(collection(db, 'problems'), orderBy('createdAt', 'desc')));
      setAllProblems(problemsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Problem)));
      
      // Fetch all organizations for contest selection
      const orgsSnap = await getDocs(query(collection(db, 'organizations'), orderBy('name', 'asc')));
      setAllOrganizations(orgsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Organization)));
      
      setChecking(false);
    };
    checkAdmin();
  }, []);

  const addTestCase = () => setTestCases([...testCases, { input: '', output: '', isSample: false }]);
  const removeTestCase = (idx: number) => setTestCases(testCases.filter((_, i) => i !== idx));
  const updateTestCase = (idx: number, field: keyof TestCase, value: any) => {
    const newTC = [...testCases];
    newTC[idx] = { ...newTC[idx], [field]: value };
    setTestCases(newTC);
  };

  const handleProblemSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setSubmitting(true);

    try {
      const problemData: Omit<Problem, 'id'> = {
        title,
        slug: slug || title.toLowerCase().replace(/\s+/g, '-'),
        description,
        inputFormat,
        outputFormat,
        constraints,
        difficulty,
        points,
        timeLimit,
        memoryLimit,
        tags: tags.split(',').map(t => t.trim()).filter(t => t),
        testCases,
        createdAt: serverTimestamp(),
        authorId: auth.currentUser?.uid || ''
      };

      await addDoc(collection(db, 'problems'), problemData);
      alert("Problem added successfully!");
      navigate('/');
    } catch (error) {
      console.error(error);
      alert("Failed to add problem.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleContestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setSubmitting(true);

    try {
      const selectedOrg = allOrganizations.find(o => o.id === selectedOrgId);
      const contestData: Omit<Contest, 'id'> = {
        title: contestTitle,
        description: contestDesc,
        startTime: new Date(startTime),
        endTime: new Date(endTime),
        problems: selectedProblems,
        organizationId: selectedOrgId || undefined,
        organizationName: selectedOrg?.name || undefined,
        authorId: auth.currentUser?.uid || '',
        authorName: auth.currentUser?.displayName || 'Admin',
        createdAt: serverTimestamp(),
        status: 'Upcoming'
      };

      await addDoc(collection(db, 'contests'), contestData);
      alert("Contest created successfully!");
      navigate('/contests');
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

  if (checking) return (
    <div className="flex items-center justify-center h-[calc(100vh-64px)]">
      <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
    </div>
  );

  if (!isAdmin) return (
    <div className="max-w-md mx-auto mt-20 p-8 bg-white border border-emerald-100 rounded-2xl text-center shadow-sm">
      <ShieldCheck className="w-12 h-12 text-rose-500 mx-auto mb-4" />
      <h2 className="text-2xl font-bold text-slate-900 mb-2">Access Restricted</h2>
      <p className="text-slate-500 mb-6">Only administrators can add or edit content.</p>
      <button onClick={() => navigate('/')} className="text-emerald-500 hover:underline">Return to archive</button>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
        <div>
          <h1 className="text-4xl font-display font-bold text-slate-900 mb-2">Admin Dashboard</h1>
          <p className="text-slate-500">Manage problems and contests.</p>
        </div>
        <div className="flex bg-white border border-emerald-100 rounded-2xl p-1 shadow-sm">
          {(['Problems', 'Contests'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold transition-all ${
                activeTab === tab 
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20' 
                  : 'text-slate-500 hover:text-emerald-600 hover:bg-emerald-50'
              }`}
            >
              {tab === 'Problems' ? <List className="w-4 h-4" /> : <Trophy className="w-4 h-4" />}
              {tab}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'Problems' ? (
        <form onSubmit={handleProblemSubmit} className="space-y-8">
          <div className="bg-white border border-emerald-100 rounded-2xl p-8 space-y-6 shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-mono uppercase tracking-widest text-slate-400">Problem Title</label>
                <input
                  required
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-emerald-50/50 border border-emerald-100 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-emerald-500/50"
                  placeholder="e.g. Sum of Two Numbers"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-mono uppercase tracking-widest text-slate-400">Slug (URL)</label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="w-full bg-emerald-50/50 border border-emerald-100 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-emerald-500/50"
                  placeholder="sum-of-two-numbers"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-mono uppercase tracking-widest text-slate-400">Description (Markdown)</label>
              <textarea
                required
                rows={6}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-emerald-50/50 border border-emerald-100 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-emerald-500/50 font-mono text-sm"
                placeholder="Describe the problem clearly..."
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-mono uppercase tracking-widest text-slate-400">Difficulty</label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as any)}
                  className="w-full bg-emerald-50/50 border border-emerald-100 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-emerald-500/50"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-mono uppercase tracking-widest text-slate-400">Time Limit (s)</label>
                <input
                  type="number"
                  step="0.1"
                  value={timeLimit}
                  onChange={(e) => setTimeLimit(Number(e.target.value))}
                  className="w-full bg-emerald-50/50 border border-emerald-100 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-emerald-500/50"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-mono uppercase tracking-widest text-slate-400">Memory Limit (KB)</label>
                <input
                  type="number"
                  value={memoryLimit}
                  onChange={(e) => setMemoryLimit(Number(e.target.value))}
                  className="w-full bg-emerald-50/50 border border-emerald-100 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-emerald-500/50"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-mono uppercase tracking-widest text-slate-400">Points</label>
                <input
                  type="number"
                  value={points}
                  onChange={(e) => setPoints(Number(e.target.value))}
                  className="w-full bg-emerald-50/50 border border-emerald-100 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-emerald-500/50"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-mono uppercase tracking-widest text-slate-400">Tags (comma separated)</label>
              <input
                type="text"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                className="w-full bg-emerald-50/50 border border-emerald-100 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-emerald-500/50"
                placeholder="math, dynamic programming, strings"
              />
            </div>
          </div>

          <div className="bg-white border border-emerald-100 rounded-2xl p-8 space-y-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-slate-900">Test Cases</h3>
              <button
                type="button"
                onClick={addTestCase}
                className="flex items-center gap-2 text-emerald-600 hover:text-emerald-500 text-sm font-bold transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Test Case
              </button>
            </div>

            <div className="space-y-6">
              {testCases.map((tc, idx) => (
                <div key={idx} className="p-6 bg-emerald-50/30 border border-emerald-100 rounded-xl space-y-4 relative group">
                  <button
                    type="button"
                    onClick={() => removeTestCase(idx)}
                    className="absolute top-4 right-4 text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-slate-400">Input</label>
                      <textarea
                        rows={3}
                        value={tc.input}
                        onChange={(e) => updateTestCase(idx, 'input', e.target.value)}
                        className="w-full bg-white border border-emerald-100 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-emerald-500/50 font-mono text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-widest text-slate-400">Output</label>
                      <textarea
                        rows={3}
                        value={tc.output}
                        onChange={(e) => updateTestCase(idx, 'output', e.target.value)}
                        className="w-full bg-white border border-emerald-100 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-emerald-500/50 font-mono text-xs"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id={`sample-${idx}`}
                      checked={tc.isSample}
                      onChange={(e) => updateTestCase(idx, 'isSample', e.target.checked)}
                      className="w-4 h-4 rounded border-emerald-200 bg-white text-emerald-600 focus:ring-emerald-500/50"
                    />
                    <label htmlFor={`sample-${idx}`} className="text-xs text-slate-500">Show as sample in problem statement</label>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white px-8 py-3 rounded-xl font-bold transition-all shadow-lg shadow-emerald-600/20"
            >
              {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
              Save Problem
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleContestSubmit} className="space-y-8">
          <div className="bg-white border border-emerald-100 rounded-2xl p-8 space-y-6 shadow-sm">
            <div className="space-y-2">
              <label className="text-xs font-mono uppercase tracking-widest text-slate-400">Contest Title</label>
              <input
                required
                type="text"
                value={contestTitle}
                onChange={(e) => setContestTitle(e.target.value)}
                className="w-full bg-emerald-50/50 border border-emerald-100 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-emerald-500/50"
                placeholder="e.g. Weekly Contest #1"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-mono uppercase tracking-widest text-slate-400">Description</label>
              <textarea
                required
                rows={4}
                value={contestDesc}
                onChange={(e) => setContestDesc(e.target.value)}
                className="w-full bg-emerald-50/50 border border-emerald-100 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-emerald-500/50"
                placeholder="Describe the contest rules and details..."
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-mono uppercase tracking-widest text-slate-400">Start Time</label>
                <input
                  required
                  type="datetime-local"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full bg-emerald-50/50 border border-emerald-100 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-emerald-500/50"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-mono uppercase tracking-widest text-slate-400">End Time</label>
                <input
                  required
                  type="datetime-local"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full bg-emerald-50/50 border border-emerald-100 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-emerald-500/50"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-mono uppercase tracking-widest text-slate-400">Organization (Optional)</label>
              <select
                value={selectedOrgId}
                onChange={(e) => setSelectedOrgId(e.target.value)}
                className="w-full bg-emerald-50/50 border border-emerald-100 rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-emerald-500/50"
              >
                <option value="">Public Contest (No Organization)</option>
                {allOrganizations.map(org => (
                  <option key={org.id} value={org.id}>{org.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="bg-white border border-emerald-100 rounded-2xl p-8 space-y-6 shadow-sm">
            <h3 className="text-xl font-bold text-slate-900">Select Problems</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {allProblems.map(p => (
                <div
                  key={p.id}
                  onClick={() => toggleProblemSelection(p.id)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                    selectedProblems.includes(p.id)
                      ? 'bg-emerald-100 border-emerald-500 text-emerald-900 shadow-md'
                      : 'bg-emerald-50/30 border-emerald-100 text-slate-600 hover:bg-emerald-50'
                  }`}
                >
                  <div>
                    <div className="font-bold text-sm">{p.title}</div>
                    <div className="text-[10px] uppercase tracking-widest opacity-60">{p.difficulty} · {p.points} pts</div>
                  </div>
                  {selectedProblems.includes(p.id) && <ShieldCheck className="w-5 h-5 text-emerald-600" />}
                </div>
              ))}
            </div>
            {selectedProblems.length === 0 && (
              <div className="flex items-center gap-2 text-amber-600 bg-amber-50 p-4 rounded-xl text-sm">
                <AlertCircle className="w-4 h-4" />
                Please select at least one problem for the contest.
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting || selectedProblems.length === 0}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white px-8 py-3 rounded-xl font-bold transition-all shadow-lg shadow-emerald-600/20"
            >
              {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Trophy className="w-5 h-5" />}
              Create Contest
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
