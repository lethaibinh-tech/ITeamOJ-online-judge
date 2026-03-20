import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { db, auth } from '../firebase';
import { doc, getDoc, collection, addDoc, serverTimestamp, updateDoc, increment, setDoc } from 'firebase/firestore';
import { Problem, LANGUAGES, Submission } from '../types';
import Editor from '@monaco-editor/react';
import ReactMarkdown from 'react-markdown';
import { Play, Send, Clock, Database, ChevronLeft, AlertCircle, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function ProblemDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [problem, setProblem] = useState<Problem | null>(null);
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState(LANGUAGES[0]);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'description' | 'submissions'>('description');

  useEffect(() => {
    if (!id) return;
    getDoc(doc(db, 'problems', id)).then(s => {
      if (s.exists()) {
        const data = s.data() as Problem;
        setProblem(data);
        // Set default code based on language
        setCode(getDefaultCode(LANGUAGES[0].id));
      }
      setLoading(false);
    });
  }, [id]);

  const getDefaultCode = (langId: number) => {
    switch (langId) {
      case 54: return '#include <iostream>\nusing namespace std;\n\nint main() {\n    // your code here\n    return 0;\n}';
      case 71: return 'import sys\n\ndef solve():\n    # your code here\n    pass\n\nif __name__ == "__main__":\n    solve()';
      case 63: return 'const fs = require("fs");\nconst input = fs.readFileSync(0, "utf8");\n\nfunction solve() {\n    // your code here\n}\n\nsolve();';
      default: return '';
    }
  };

  const handleSubmit = async () => {
    if (!auth.currentUser) {
      alert("Please login to submit code.");
      return;
    }
    if (!problem) return;

    setSubmitting(true);
    setResult(null);

    try {
      // 1. Submit to server proxy for judging
      const res = await fetch('/api/judge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source_code: code,
          language_id: language.id,
          stdin: problem.testCases[0].input,
          expected_output: problem.testCases[0].output
        })
      });

      const judgeResult = await res.json();
      
      if (judgeResult.error) {
        throw new Error(judgeResult.error);
      }

      // 2. Map Judge0 status to our status
      let status: Submission['status'] = 'Accepted';
      if (judgeResult.status.id === 3) status = 'Accepted';
      else if (judgeResult.status.id === 4) status = 'Wrong Answer';
      else if (judgeResult.status.id === 5) status = 'Time Limit Exceeded';
      else if (judgeResult.status.id === 6) status = 'Compilation Error';
      else if (judgeResult.status.id >= 7 && judgeResult.status.id <= 12) status = 'Runtime Error';
      else status = 'Wrong Answer';

      const submissionData: Omit<Submission, 'id'> = {
        problemId: id!,
        problemTitle: problem.title,
        userId: auth.currentUser.uid,
        userName: auth.currentUser.displayName || 'Anonymous',
        languageId: language.id,
        languageName: language.name,
        sourceCode: code,
        status,
        time: judgeResult.time || 0,
        memory: judgeResult.memory || 0,
        createdAt: serverTimestamp(),
        errorMessage: judgeResult.compile_output || judgeResult.stderr || ''
      };

      await addDoc(collection(db, 'submissions'), submissionData);
      setResult(judgeResult);
      
      if (status === 'Accepted') {
        // Update user stats
        const statsRef = doc(db, 'userStats', auth.currentUser.uid);
        const statsSnap = await getDoc(statsRef);
        
        if (statsSnap.exists()) {
          await updateDoc(statsRef, {
            solvedCount: increment(1),
            totalPoints: increment(problem.points),
            rating: increment(Math.floor(problem.points / 10)) // Simple rating increase logic
          });
        } else {
          await setDoc(statsRef, {
            userId: auth.currentUser.uid,
            displayName: auth.currentUser.displayName || 'Anonymous',
            photoURL: auth.currentUser.photoURL || '',
            solvedCount: 1,
            totalPoints: problem.points,
            rating: 1000 + Math.floor(problem.points / 10) // Base rating 1000
          });
        }
      }

    } catch (error: any) {
      console.error(error);
      alert(error.message || "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-[calc(100vh-64px)]">
      <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
    </div>
  );

  if (!problem) return (
    <div className="text-center py-20">
      <h2 className="text-2xl font-bold text-white">Problem not found</h2>
      <button onClick={() => navigate('/')} className="mt-4 text-emerald-500 hover:underline">Back to archive</button>
    </div>
  );

  return (
    <div className="h-[calc(100vh-64px)] flex flex-col md:flex-row overflow-hidden">
      {/* Left Panel: Problem Statement */}
      <div className="w-full md:w-1/2 h-full overflow-y-auto border-r border-emerald-100 bg-white p-6 custom-scrollbar">
        <div className="flex items-center gap-2 text-slate-400 mb-6 hover:text-emerald-600 transition-colors cursor-pointer" onClick={() => navigate('/')}>
          <ChevronLeft className="w-4 h-4" />
          <span className="text-sm font-medium">Back to archive</span>
        </div>

        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
              problem.difficulty === 'Easy' ? 'bg-emerald-100 text-emerald-700' :
              problem.difficulty === 'Medium' ? 'bg-amber-100 text-amber-700' :
              'bg-rose-100 text-rose-700'
            }`}>
              {problem.difficulty}
            </span>
            <h1 className="text-4xl font-display font-bold text-slate-900">{problem.title}</h1>
          </div>

          <div className="flex items-center gap-6 text-xs text-slate-500 font-mono uppercase tracking-widest border-b border-emerald-50 pb-6 mb-8">
            <div className="flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-emerald-500" />
              Time Limit: {problem.timeLimit}s
            </div>
            <div className="flex items-center gap-2">
              <Database className="w-3.5 h-3.5 text-emerald-500" />
              Memory Limit: {Math.round(problem.memoryLimit / 1024)}MB
            </div>
          </div>

          <div className="prose prose-slate prose-sm max-w-none">
            <ReactMarkdown>{problem.description}</ReactMarkdown>
            
            {problem.inputFormat && (
              <>
                <h3 className="text-lg font-semibold text-slate-900 mt-8 mb-2">Input Format</h3>
                <ReactMarkdown>{problem.inputFormat}</ReactMarkdown>
              </>
            )}

            {problem.outputFormat && (
              <>
                <h3 className="text-lg font-semibold text-slate-900 mt-6 mb-2">Output Format</h3>
                <ReactMarkdown>{problem.outputFormat}</ReactMarkdown>
              </>
            )}

            {problem.constraints && (
              <>
                <h3 className="text-lg font-semibold text-slate-900 mt-6 mb-2">Constraints</h3>
                <ReactMarkdown>{problem.constraints}</ReactMarkdown>
              </>
            )}

            <h3 className="text-lg font-semibold text-slate-900 mt-8 mb-4">Sample Test Cases</h3>
            {problem.testCases.filter(t => t.isSample).map((tc, i) => (
              <div key={i} className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                <div>
                  <div className="text-[10px] uppercase tracking-widest text-slate-400 mb-1.5 ml-1">Sample Input {i+1}</div>
                  <pre className="bg-emerald-50 p-4 rounded-xl border border-emerald-100 text-xs font-mono text-slate-700 overflow-x-auto">
                    {tc.input}
                  </pre>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-widest text-slate-400 mb-1.5 ml-1">Sample Output {i+1}</div>
                  <pre className="bg-emerald-50 p-4 rounded-xl border border-emerald-100 text-xs font-mono text-slate-700 overflow-x-auto">
                    {tc.output}
                  </pre>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel: Editor & Results */}
      <div className="w-full md:w-1/2 h-full flex flex-col bg-emerald-50">
        <div className="flex items-center justify-between px-4 py-3 border-b border-emerald-100 bg-white">
          <div className="flex items-center gap-3">
            <select
              value={language.id}
              onChange={(e) => {
                const lang = LANGUAGES.find(l => l.id === Number(e.target.value))!;
                setLanguage(lang);
                setCode(getDefaultCode(lang.id));
              }}
              className="bg-white border border-emerald-100 rounded-lg px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-500/50"
            >
              {LANGUAGES.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-1.5 rounded-lg text-xs font-bold transition-all"
            >
              {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              Submit Code
            </button>
          </div>
        </div>

        <div className="flex-1 relative">
          <Editor
            height="100%"
            theme="vs-light"
            language={language.monaco}
            value={code}
            onChange={(v) => setCode(v || '')}
            options={{
              fontSize: 14,
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              padding: { top: 16 },
              fontFamily: "'JetBrains Mono', monospace",
              automaticLayout: true,
            }}
          />
        </div>

        {/* Results Panel */}
        <AnimatePresence>
          {result && (
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="absolute bottom-0 left-0 right-0 bg-white border-t border-emerald-100 p-6 shadow-2xl z-20"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  {result.status.id === 3 ? (
                    <div className="flex items-center gap-2 text-emerald-600 font-bold">
                      <CheckCircle2 className="w-5 h-5" />
                      <span>Accepted</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-rose-600 font-bold">
                      <XCircle className="w-5 h-5" />
                      <span>{result.status.description}</span>
                    </div>
                  )}
                </div>
                <button onClick={() => setResult(null)} className="text-slate-400 hover:text-slate-900">
                  Close
                </button>
              </div>

              <div className="grid grid-cols-3 gap-4 mb-4">
                <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-100">
                  <div className="text-[10px] text-emerald-600 uppercase tracking-widest mb-1">Time</div>
                  <div className="text-sm font-mono text-slate-900">{result.time || 0}s</div>
                </div>
                <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-100">
                  <div className="text-[10px] text-emerald-600 uppercase tracking-widest mb-1">Memory</div>
                  <div className="text-sm font-mono text-slate-900">{Math.round(result.memory || 0)} KB</div>
                </div>
                <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-100">
                  <div className="text-[10px] text-emerald-600 uppercase tracking-widest mb-1">Status Code</div>
                  <div className="text-sm font-mono text-slate-900">{result.status.id}</div>
                </div>
              </div>

              {(result.compile_output || result.stderr) && (
                <div className="mt-4">
                  <div className="text-[10px] text-rose-600 uppercase tracking-widest mb-2 flex items-center gap-2 font-bold">
                    <AlertCircle className="w-3 h-3" />
                    Error Details
                  </div>
                  <pre className="bg-rose-50 border border-rose-100 p-4 rounded-xl text-xs font-mono text-rose-700 overflow-x-auto max-h-40">
                    {result.compile_output || result.stderr}
                  </pre>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
