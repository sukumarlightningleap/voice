"use client";

import { useState, useEffect, useRef } from "react";
import { Mic, Square, Type, Play, Plus, UploadCloud, Activity, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function VoiceDashboard() {
  const [activeTab, setActiveTab] = useState("stt");

  // STT States
  const [isRecordingSTT, setIsRecordingSTT] = useState(false);
  const [transcription, setTranscription] = useState("");
  const recognitionRef = useRef<any>(null);

  // TTS States
  const [ttsText, setTtsText] = useState("");
  const [isSynthesizing, setIsSynthesizing] = useState(false);

  // Cloning States
  const [cloneName, setCloneName] = useState("");
  const [cloneFile, setCloneFile] = useState<File | null>(null);

  // --- 1. SPEECH-TO-TEXT LOGIC (TOGGLE MODE) ---
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;

      recognitionRef.current.onresult = (event: any) => {
        let finalTranscript = "";
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          }
        }
        if (finalTranscript) {
          setTranscription(prev => prev + (prev ? " " : "") + finalTranscript);
        }
      };
    }
  }, []);

  const toggleSTT = () => {
    if (!recognitionRef.current) return;
    if (isRecordingSTT) {
      recognitionRef.current.stop();
      setIsRecordingSTT(false);
    } else {
      recognitionRef.current.start();
      setIsRecordingSTT(true);
    }
  };

  // --- 2. TEXT-TO-SPEECH LOGIC ---
  const handleSynthesize = () => {
    if (!ttsText) return;
    setIsSynthesizing(true);
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(ttsText);
    utterance.onend = () => setIsSynthesizing(false);
    const voices = window.speechSynthesis.getVoices();
    utterance.voice = voices.find(v => v.lang.includes("en")) || voices[0];
    window.speechSynthesis.speak(utterance);
  };

  // --- 3. SPACEBAR TOGGLE HANDLER ---
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeTab === "stt" && e.code === "Space" && document.activeElement?.tagName !== "TEXTAREA") {
        e.preventDefault();
        toggleSTT();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isRecordingSTT, activeTab]);

  // Visualizer Component
  const RecordingWave = () => (
    <div className="flex items-end justify-center space-x-1 h-12">
      {[...Array(12)].map((_, i) => (
        <motion.div
          key={i}
          className="w-1.5 bg-indigo-500 rounded-full"
          animate={{ height: ["20%", "100%", "40%", "80%", "20%"] }}
          transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.05 }}
        />
      ))}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col font-sans">
      <header className="border-b bg-white px-8 py-5 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center space-x-2">
          <Activity className="text-indigo-600" size={24} />
          <h1 className="text-xl font-bold tracking-tight">Voice<span className="text-slate-400 font-medium">Platform</span></h1>
        </div>
      </header>

      <main className="max-w-5xl w-full mx-auto mt-12 px-6 pb-24">
        <div className="flex space-x-1 bg-slate-200/60 p-1.5 rounded-2xl w-max mb-10 mx-auto">
          {[
            { id: "stt", icon: Type, label: "Dictation" },
            { id: "clone", icon: Plus, label: "Cloning" },
            { id: "tts", icon: Play, label: "Synthesis" },
          ].map((tab) => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`relative flex items-center space-x-2 px-6 py-3 rounded-xl text-sm font-semibold transition-colors ${activeTab === tab.id ? "text-indigo-700" : "text-slate-500"}`}>
              {activeTab === tab.id && <motion.div layoutId="tab-bg" className="absolute inset-0 bg-white shadow-sm rounded-xl" />}
              <span className="relative z-10 flex items-center space-x-2"><tab.icon size={16} /><span>{tab.label}</span></span>
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {activeTab === "stt" && (
            <motion.div key="stt" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-col items-center">
              <div className="w-full bg-white rounded-[2rem] shadow-sm border border-slate-100 p-10 min-h-[500px] relative flex flex-col">
                <div className="absolute top-8 right-8 flex items-center space-x-3">
                  <span className="text-sm font-medium text-slate-400">{isRecordingSTT ? "Listening..." : "Press Spacebar to Start"}</span>
                  <div className={`w-2.5 h-2.5 rounded-full ${isRecordingSTT ? "bg-rose-500 animate-pulse" : "bg-slate-200"}`} />
                </div>
                <h2 className="text-2xl font-semibold mb-6">Live Dictation</h2>
                <textarea value={transcription} onChange={(e) => setTranscription(e.target.value)} className="flex-1 w-full bg-transparent border-none text-2xl leading-relaxed resize-none outline-none text-slate-700 font-medium" />

                <AnimatePresence>
                  {isRecordingSTT && (
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute bottom-10 left-0 right-0 flex justify-center">
                      <div className="bg-indigo-50/50 border border-indigo-100 px-6 py-3 rounded-2xl flex items-center space-x-4">
                        <RecordingWave />
                        <span className="text-indigo-600 font-bold text-xs tracking-widest uppercase">Recording Audio</span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <div className="fixed bottom-12 flex justify-center w-full left-0 pointer-events-none">
                <button onClick={toggleSTT} className={`pointer-events-auto w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 shadow-2xl ${isRecordingSTT ? "bg-rose-500 scale-95 shadow-rose-200" : "bg-indigo-600 shadow-indigo-200 hover:bg-indigo-700 hover:-translate-y-1"}`}>
                  {isRecordingSTT ? <Square className="text-white" fill="white" size={24} /> : <Mic className="text-white" size={32} />}
                </button>
              </div>
            </motion.div>
          )}

          {activeTab === "clone" && (
            <motion.div key="clone" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="max-w-3xl mx-auto bg-white rounded-[2rem] shadow-sm border p-10">
              <h2 className="text-2xl font-semibold mb-6">Instant Voice Clone</h2>
              <div className="grid grid-cols-2 gap-6 mb-8">
                <label className="border-2 border-dashed rounded-3xl p-8 flex flex-col items-center cursor-pointer transition-all border-slate-200 hover:bg-slate-50">
                  <input type="file" className="hidden" onChange={(e) => setCloneFile(e.target.files?.[0] || null)} />
                  <UploadCloud size={32} className="text-slate-400 mb-2" />
                  <span className="text-sm font-medium">{cloneFile ? cloneFile.name : "Select Sample"}</span>
                </label>
                <button className="border-2 border-dashed rounded-3xl p-8 flex flex-col items-center border-slate-200 hover:bg-slate-50">
                  <Mic size={32} className="text-slate-400 mb-2" />
                  <span className="text-sm font-medium">Capture Live</span>
                </button>
              </div>
              <input type="text" value={cloneName} onChange={(e) => setCloneName(e.target.value)} placeholder="Assign Voice Identity" className="w-full bg-slate-50 border rounded-xl px-4 py-3 mb-6 outline-none focus:ring-2 focus:ring-indigo-500 transition-all" />
              <button className="w-full bg-slate-900 text-white font-semibold py-4 rounded-xl shadow-lg hover:bg-slate-800 transition-all">Create Voice Identity</button>
            </motion.div>
          )}

          {activeTab === "tts" && (
            <motion.div key="tts" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="max-w-4xl mx-auto bg-white rounded-[2rem] shadow-sm border overflow-hidden flex flex-col h-[600px]">
              <div className="bg-slate-50 border-b p-6 flex justify-between items-center">
                <div className="flex items-center space-x-3">
                  <Play size={18} className="text-indigo-600" />
                  <span className="text-sm font-bold text-slate-500 tracking-wide uppercase">Engine Active</span>
                </div>
                <button onClick={handleSynthesize} disabled={isSynthesizing || !ttsText} className="bg-indigo-600 text-white px-8 py-2.5 rounded-xl font-semibold hover:bg-indigo-700 transition-all flex items-center space-x-2 shadow-lg shadow-indigo-100 disabled:bg-slate-300">
                  {isSynthesizing ? <Loader2 className="animate-spin" size={18} /> : <Play size={18} fill="currentColor" />}
                  <span>Synthesize</span>
                </button>
              </div>
              <textarea value={ttsText} onChange={(e) => setTtsText(e.target.value)} className="flex-1 p-10 text-2xl leading-relaxed resize-none outline-none text-slate-700 font-medium" />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
