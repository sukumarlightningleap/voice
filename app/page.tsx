"use client";

import { useState, useEffect, useRef } from "react";
import { Mic, Square, Type, Play, Plus, UploadCloud, Activity, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function VoiceDashboard() {
  const [activeTab, setActiveTab] = useState("stt");

  // STT States
  const [isRecordingSTT, setIsRecordingSTT] = useState(false);
  const [transcription, setTranscription] = useState("");
  const [isProcessingSTT, setIsProcessingSTT] = useState(false);

  // Cloning States
  const [cloneName, setCloneName] = useState("");
  const [cloneFile, setCloneFile] = useState<File | null>(null);
  const [isRecordingClone, setIsRecordingClone] = useState(false);
  const [isCloning, setIsCloning] = useState(false);
  const [clonedVoices, setClonedVoices] = useState<{id: string, name: string}[]>([]);

  // TTS States
  const [ttsText, setTtsText] = useState("");
  const [selectedVoice, setSelectedVoice] = useState("21m00Tcm4TlvDq8ikWAM");
  const [isSynthesizing, setIsSynthesizing] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<BlobPart[]>([]);

  // --- 1. GLOBAL SPACEBAR FOR DICTATION ---
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeTab === "stt" && e.code === "Space" && !isRecordingSTT && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") {
        e.preventDefault();
        startSTT();
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (activeTab === "stt" && e.code === "Space" && isRecordingSTT) {
        e.preventDefault();
        stopSTT();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [isRecordingSTT, activeTab]);

  // --- 2. SHARED AUDIO RECORDER LOGIC ---
  const startSTT = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      mediaRecorder.ondataavailable = (e) => audioChunksRef.current.push(e.data);
      mediaRecorder.onstop = async () => {
        const blob = new Blob(audioChunksRef.current, { type: "audio/wav" });
        await processSTT(blob);
      };
      mediaRecorder.start();
      setIsRecordingSTT(true);
    } catch (err) { alert("Mic denied"); }
  };

  const stopSTT = () => {
    mediaRecorderRef.current?.stop();
    setIsRecordingSTT(false);
  };

  const processSTT = async (audioBlob: Blob) => {
    setIsProcessingSTT(true);
    const formData = new FormData();
    formData.append("file", audioBlob);
    try {
      const res = await fetch("/api/stt", { method: "POST", body: formData });
      const data = await res.json();
      if (data.text) setTranscription(p => p + (p ? " " : "") + data.text);
    } catch (e) { console.error(e); } finally { setIsProcessingSTT(false); }
  };

  // --- 3. CLONE LOGIC (UPLOAD & RECORD) ---
  const handleCloneSubmit = async () => {
    if (!cloneFile || !cloneName) return alert("Please provide a name and audio.");
    setIsCloning(true);
    const formData = new FormData();
    formData.append("file", cloneFile);
    formData.append("name", cloneName);
    try {
      const res = await fetch("/api/clone", { method: "POST", body: formData });
      const data = await res.json();
      if (data.voice_id) {
        setClonedVoices([...clonedVoices, { id: data.voice_id, name: cloneName }]);
        setSelectedVoice(data.voice_id);
        alert("Clone successful! Voice added to TTS.");
        setActiveTab("tts");
      } else { alert(data.error || "Cloning failed"); }
    } catch (e) { console.error(e); } finally { setIsCloning(false); }
  };

  // --- 4. TTS LOGIC ---
  const handleSynthesize = async () => {
    setIsSynthesizing(true);
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: ttsText, voice_id: selectedVoice }),
      });
      const audioBlob = await res.blob();
      new Audio(URL.createObjectURL(audioBlob)).play();
    } catch (e) { alert("Check API Quota"); } finally { setIsSynthesizing(false); }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      <header className="border-b bg-white px-8 py-5 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center space-x-2">
          <Activity className="text-indigo-600" size={24} />
          <h1 className="text-xl font-bold tracking-tight">Voice<span className="text-indigo-600">Platform</span></h1>
        </div>
      </header>

      <main className="max-w-5xl w-full mx-auto mt-12 px-6 pb-24">
        {/* TABS */}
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
          {/* DICTATION SECTION */}
          {activeTab === "stt" && (
            <motion.div key="stt" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center">
              <div className="w-full bg-white rounded-[2rem] shadow-sm border p-10 min-h-[500px] relative flex flex-col">
                <div className="absolute top-8 right-8 flex items-center space-x-3">
                  <span className="text-sm font-medium text-slate-400">{isProcessingSTT ? "Processing..." : isRecordingSTT ? "Listening..." : "Press Spacebar"}</span>
                  <div className={`w-2.5 h-2.5 rounded-full ${isRecordingSTT ? "bg-rose-500 animate-pulse" : "bg-slate-200"}`} />
                </div>
                <h2 className="text-2xl font-semibold mb-6">Live Dictation</h2>
                <textarea value={transcription} onChange={(e) => setTranscription(e.target.value)} className="flex-1 w-full bg-transparent border-none text-2xl resize-none outline-none placeholder:text-slate-200" placeholder="Hold space and speak..." />
              </div>
              <div className="fixed bottom-12 flex justify-center w-full left-0 pointer-events-none">
                <button onMouseDown={startSTT} onMouseUp={stopSTT} className={`pointer-events-auto w-20 h-20 rounded-full flex items-center justify-center transition-all ${isRecordingSTT ? "bg-rose-500 scale-90 shadow-2xl shadow-rose-200" : "bg-indigo-600 shadow-xl shadow-indigo-100 hover:bg-indigo-700"}`}>
                  {isRecordingSTT ? <Square className="text-white" fill="white" size={24} /> : <Mic className="text-white" size={32} />}
                </button>
              </div>
            </motion.div>
          )}

          {/* CLONING SECTION */}
          {activeTab === "clone" && (
            <motion.div key="clone" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-3xl mx-auto bg-white rounded-[2rem] shadow-sm border p-10">
              <h2 className="text-2xl font-semibold mb-6">Instant Clone</h2>
              <div className="grid grid-cols-2 gap-6 mb-8">
                <label className={`border-2 border-dashed rounded-3xl p-8 flex flex-col items-center cursor-pointer transition-all ${cloneFile && !isRecordingClone ? "border-indigo-500 bg-indigo-50" : "border-slate-200"}`}>
                  <input type="file" className="hidden" onChange={(e) => setCloneFile(e.target.files?.[0] || null)} />
                  <UploadCloud size={32} className="text-slate-400 mb-2" />
                  <span className="text-sm font-medium">{cloneFile ? cloneFile.name : "Upload Sample"}</span>
                </label>
                <button
                  onMouseDown={async () => {
                    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                    mediaRecorderRef.current = new MediaRecorder(stream);
                    audioChunksRef.current = [];
                    mediaRecorderRef.current.ondataavailable = e => audioChunksRef.current.push(e.data);
                    mediaRecorderRef.current.onstop = () => {
                        const file = new File([new Blob(audioChunksRef.current)], "mic_sample.wav", { type: "audio/wav" });
                        setCloneFile(file);
                    };
                    mediaRecorderRef.current.start(); setIsRecordingClone(true);
                  }}
                  onMouseUp={() => { mediaRecorderRef.current?.stop(); setIsRecordingClone(false); }}
                  className={`border-2 border-dashed rounded-3xl p-8 flex flex-col items-center transition-all ${isRecordingClone ? "border-rose-500 bg-rose-50" : "border-slate-200"}`}
                >
                  <Mic size={32} className={isRecordingClone ? "text-rose-500" : "text-slate-400"} />
                  <span className="text-sm font-medium">{isRecordingClone ? "Recording..." : "Hold to Record"}</span>
                </button>
              </div>
              <input type="text" value={cloneName} onChange={(e) => setCloneName(e.target.value)} placeholder="Voice Name" className="w-full bg-slate-50 border rounded-xl px-4 py-3 mb-6 outline-none" />
              <button onClick={handleCloneSubmit} disabled={isCloning} className="w-full bg-slate-900 text-white font-semibold py-4 rounded-xl disabled:bg-slate-300">
                {isCloning ? "Generating AI Voice..." : "Create Clone"}
              </button>
            </motion.div>
          )}

          {/* TTS SECTION */}
          {activeTab === "tts" && (
            <motion.div key="tts" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-4xl mx-auto bg-white rounded-[2rem] shadow-sm border overflow-hidden flex flex-col h-[600px]">
              <div className="bg-slate-50 border-b p-6 flex justify-between items-center">
                <select value={selectedVoice} onChange={(e) => setSelectedVoice(e.target.value)} className="bg-white border px-4 py-2.5 rounded-xl text-sm font-medium outline-none w-64">
                  <optgroup label="Standard">
                    <option value="21m00Tcm4TlvDq8ikWAM">Rachel</option>
                    <option value="29vD33N1CtxCmqQRPOHJ">Drew</option>
                  </optgroup>
                  {clonedVoices.length > 0 && (
                    <optgroup label="Your Clones">
                      {clonedVoices.map(v => <option key={v.id} value={v.id}>{v.name} ✨</option>)}
                    </optgroup>
                  )}
                </select>
                <button onClick={handleSynthesize} disabled={isSynthesizing || !ttsText} className="bg-indigo-600 text-white px-8 py-2.5 rounded-xl font-semibold disabled:bg-slate-300 flex items-center space-x-2">
                  {isSynthesizing ? <Loader2 className="animate-spin" size={18} /> : <Play size={18} />}
                  <span>Synthesize</span>
                </button>
              </div>
              <textarea value={ttsText} onChange={(e) => setTtsText(e.target.value)} className="flex-1 p-10 text-2xl resize-none outline-none" placeholder="Enter text..." />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
