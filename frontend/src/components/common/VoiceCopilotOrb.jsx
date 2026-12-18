import { useState, useEffect, useRef } from 'react';
import Vapi from '@vapi-ai/web';
import {
  Mic,
  MicOff,
  PhoneOff,
  X,
  Sparkles,
  Send,
  Loader2,
  Volume2,
  MessageSquare,
} from 'lucide-react';

const VAPI_PUBLIC_KEY =
  import.meta.env.VITE_VAPI_PUBLIC_KEY || '0febe777-7f74-4dac-8d70-ac72c9c5d121';
const VAPI_ASSISTANT_ID =
  import.meta.env.VITE_VAPI_ASSISTANT_ID || 'a4af8d6d-492f-4bb1-bd0b-ba4879cc8c10';

// Resolve Vapi constructor across ESM and CommonJS bundlers
function createVapiInstance(key) {
  const VapiConstructor = typeof Vapi === 'function' ? Vapi : (Vapi?.default || Vapi);
  return new VapiConstructor(key);
}

export default function VoiceCopilotOrb() {
  const [isOpen, setIsOpen] = useState(false);
  const [isCalling, setIsCalling] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [volume, setVolume] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [lastRole, setLastRole] = useState('');
  const [textInput, setTextInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const vapiRef = useRef(null);

  // Initialize Vapi client once
  useEffect(() => {
    try {
      const vapi = createVapiInstance(VAPI_PUBLIC_KEY);
      vapiRef.current = vapi;

      vapi.on('call-start', () => {
        setIsConnecting(false);
        setIsCalling(true);
        setIsListening(true);
      });

      vapi.on('call-end', () => {
        setIsConnecting(false);
        setIsCalling(false);
        setIsSpeaking(false);
        setIsListening(false);
        setVolume(0);
      });

      vapi.on('speech-start', () => {
        setIsSpeaking(true);
        setIsListening(false);
      });

      vapi.on('speech-end', () => {
        setIsSpeaking(false);
        setIsListening(true);
      });

      vapi.on('volume-level', (vol) => {
        setVolume(vol || 0);
      });

      vapi.on('message', (msg) => {
        if (msg.type === 'transcript') {
          setTranscript(msg.transcript || '');
          setLastRole(msg.role || 'assistant');
        }
      });

      vapi.on('error', (err) => {
        console.error('Vapi WebRTC Error:', err);
        setIsConnecting(false);
        setIsCalling(false);
        const detail =
          err?.message ||
          err?.error?.message ||
          (typeof err === 'string' ? err : 'Connection error. Check microphone.');
        setErrorMsg(detail);
      });
    } catch (e) {
      console.warn('Vapi Web Client init deferred:', e);
      setErrorMsg(e?.message || 'Failed to initialize Vapi');
    }

    return () => {
      if (vapiRef.current) {
        try {
          vapiRef.current.stop();
        } catch (_) {}
      }
    };
  }, []);

  const startVoiceCall = async () => {
    if (isCalling || isConnecting) return;
    setErrorMsg('');
    try {
      setIsConnecting(true);
      if (!vapiRef.current) {
        vapiRef.current = createVapiInstance(VAPI_PUBLIC_KEY);
      }
      await vapiRef.current.start(VAPI_ASSISTANT_ID);
    } catch (err) {
      console.error('Failed to start Vapi call:', err);
      setIsConnecting(false);
      setErrorMsg(err?.message || 'Failed to start call. Check mic permission.');
    }
  };

  const endVoiceCall = () => {
    if (vapiRef.current && (isCalling || isConnecting)) {
      vapiRef.current.stop();
    }
    setIsCalling(false);
    setIsConnecting(false);
    setIsSpeaking(false);
  };

  const toggleCall = () => {
    if (isCalling || isConnecting) {
      endVoiceCall();
    } else {
      startVoiceCall();
    }
  };

  const handleChipClick = (query) => {
    if (!isCalling) {
      startVoiceCall();
    }
    if (vapiRef.current && isCalling) {
      vapiRef.current.send({
        type: 'add-message',
        message: {
          role: 'user',
          content: query,
        },
      });
    }
    setTranscript(`"${query}"`);
    setLastRole('user');
  };

  const handleSendText = (e) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    const msg = textInput.trim();
    setTextInput('');
    if (!isCalling) {
      startVoiceCall();
    }
    if (vapiRef.current && isCalling) {
      vapiRef.current.send({
        type: 'add-message',
        message: {
          role: 'user',
          content: msg,
        },
      });
    }
    setTranscript(`"${msg}"`);
    setLastRole('user');
  };

  // Dynamic Orb scale based on audio volume
  const orbScale = isSpeaking ? 1 + volume * 0.45 : isListening ? 1.02 : 1;

  return (
    <>
      {/* ─── Persistent Floating Trigger Pill (LoanSight Navy & Emerald Theme) ─── */}
      <div className="fixed bottom-6 right-6 z-40 flex items-center gap-3">
        {!isOpen && (
          <button
            onClick={() => {
              setIsOpen(true);
              if (!isCalling) startVoiceCall();
            }}
            className="group relative flex items-center gap-3 px-5 py-3 rounded-full bg-[#060E1A]/95 text-white border border-emerald-500/40 shadow-[0_8px_32px_rgba(16,185,129,0.30)] backdrop-blur-xl hover:border-emerald-400 hover:shadow-[0_12px_40px_rgba(16,185,129,0.50)] transition-all duration-300 hover:scale-105"
          >
            {/* Animated emerald glow halo */}
            <span className="absolute -inset-0.5 rounded-full bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 opacity-30 blur-sm group-hover:opacity-75 transition" />

            <div className="relative flex items-center justify-center w-7 h-7 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              {isCalling ? (
                <span className="flex h-3 w-3 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-400" />
                </span>
              ) : (
                <Sparkles className="w-4 h-4 text-emerald-300 animate-pulse" />
              )}
            </div>

            <span className="relative text-sm font-semibold tracking-wide text-slate-100 flex items-center gap-2">
              {isCalling ? 'SightBot Active' : 'Ask SightBot Voice AI'}
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            </span>
          </button>
        )}
      </div>

      {/* ─── Futuristic Orb Modal Overlay (Obsidian Navy & Verified Emerald) ─── */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#040812]/80 backdrop-blur-md animate-fadeIn">
          {/* Main Card Container */}
          <div className="relative w-full max-w-md h-[640px] max-h-[92vh] rounded-[32px] overflow-hidden bg-[#060E1A] border border-emerald-500/30 shadow-[0_0_80px_rgba(16,185,129,0.25)] flex flex-col justify-between p-6 sm:p-8 select-none">
            
            {/* Ambient Starfield & Emerald Background Glows */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-80 h-80 bg-emerald-500/10 rounded-full blur-[100px]" />
              <div className="absolute bottom-10 left-10 w-40 h-40 bg-teal-600/10 rounded-full blur-[80px]" />
              {/* Star dots */}
              <div className="absolute top-12 left-10 w-1 h-1 bg-white/40 rounded-full" />
              <div className="absolute top-24 right-16 w-1.5 h-1.5 bg-emerald-300/50 rounded-full animate-ping" />
              <div className="absolute top-44 left-16 w-1 h-1 bg-white/30 rounded-full" />
              <div className="absolute bottom-40 right-12 w-1 h-1 bg-teal-200/40 rounded-full" />
            </div>

            {/* Top Bar: Close / Status */}
            <div className="relative z-10 flex items-center justify-between w-full">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#0B1324]/80 border border-emerald-500/30 text-xs font-medium text-emerald-300 max-w-[80%] truncate">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    errorMsg
                      ? 'bg-red-400'
                      : isCalling
                      ? 'bg-emerald-400 animate-pulse'
                      : isConnecting
                      ? 'bg-amber-400 animate-pulse'
                      : 'bg-emerald-400'
                  }`}
                />
                <span className="truncate">
                  {errorMsg
                    ? errorMsg
                    : isConnecting
                    ? 'Connecting to SightBot...'
                    : isCalling
                    ? isSpeaking
                      ? 'SightBot Speaking'
                      : 'Listening (Speak now)'
                    : 'Click Orb or Mic to Speak'}
                </span>
              </div>

              <button
                onClick={() => {
                  endVoiceCall();
                  setIsOpen(false);
                }}
                className="w-9 h-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Center Area: LoanSight Glowing Emerald & Obsidian Orb */}
            <div className="relative z-10 flex flex-col items-center justify-center my-auto">
              {/* The Orb */}
              <div className="relative flex items-center justify-center mb-6">
                {/* Outer Breathing Emerald Glow Ring */}
                <div
                  className="absolute w-44 h-44 rounded-full bg-emerald-500/25 blur-2xl transition-transform duration-300 ease-out"
                  style={{
                    transform: `scale(${orbScale * 1.25})`,
                    opacity: isCalling ? 0.75 : 0.4,
                  }}
                />

                {/* Outer Neon Aura Ring */}
                <div
                  className="absolute w-36 h-36 rounded-full border border-emerald-400/40 shadow-[0_0_40px_rgba(16,185,129,0.55)] transition-all duration-200"
                  style={{
                    transform: `scale(${orbScale * 1.08})`,
                  }}
                />

                {/* The Celestial Sphere / Orb (LoanSight Emerald & Obsidian Palette) */}
                <div
                  className="relative w-32 h-32 rounded-full transition-transform duration-150 ease-out cursor-pointer overflow-hidden shadow-[inset_0_-8px_20px_rgba(6,14,26,0.95),0_0_40px_rgba(16,185,129,0.5)]"
                  style={{
                    background:
                      'radial-gradient(circle at 35% 30%, #00F5A0 0%, #10B981 35%, #047857 65%, #060E1A 100%)',
                    transform: `scale(${orbScale})`,
                  }}
                  onClick={toggleCall}
                  title={isCalling ? 'Click to stop call' : 'Click to start call'}
                >
                  {/* Internal Shimmer / Lunar Glow Sheen */}
                  <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-transparent via-emerald-200/25 to-white/40 pointer-events-none" />
                </div>
              </div>

              {/* Greeting / Dynamic Live Speech Caption */}
              <div className="text-center px-4 max-w-xs transition-all duration-300">
                {transcript ? (
                  <div className="animate-fadeIn">
                    <p className="text-xs uppercase tracking-wider font-semibold text-emerald-400 mb-1">
                      {lastRole === 'user' ? 'You said:' : 'SightBot:'}
                    </p>
                    <p className="text-sm font-medium text-emerald-100 line-clamp-3 italic">
                      "{transcript}"
                    </p>
                  </div>
                ) : (
                  <>
                    <h2 className="text-2xl font-semibold text-white tracking-tight mb-2">
                      Hello!
                    </h2>
                    <p className="text-sm font-normal text-slate-300 leading-relaxed">
                      How may I assist you with your financial needs today?
                    </p>
                  </>
                )}
              </div>
            </div>

            {/* Quick Suggestion Chips (2x2 Grid) */}
            <div className="relative z-10 grid grid-cols-2 gap-2.5 my-3">
              {[
                { label: 'Check loan eligibility', query: 'Can I check my loan eligibility?' },
                { label: 'Why was loan rejected?', query: 'Why was my loan application rejected or flagged?' },
                { label: 'Calculate EMI & tenure', query: 'Can you calculate my monthly EMI and debt burden?' },
                { label: 'Bank policy & rates', query: 'What are the interest rates for HDFC and SBI?' },
              ].map((chip, idx) => (
                <button
                  key={idx}
                  onClick={() => handleChipClick(chip.query)}
                  className="px-3.5 py-2.5 rounded-2xl border border-emerald-500/25 bg-[#0B1324]/70 hover:bg-emerald-950/40 hover:border-emerald-400/50 text-xs font-medium text-slate-200 hover:text-emerald-300 text-center transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] truncate"
                >
                  {chip.label}
                </button>
              ))}
            </div>

            {/* Bottom Action Bar: Text Query + Animated Emerald Audio Pill */}
            <div className="relative z-10 pt-2">
              <form
                onSubmit={handleSendText}
                className="relative flex items-center justify-between w-full p-1.5 pl-4 rounded-full bg-[#0B1324]/95 border border-emerald-500/30 shadow-inner backdrop-blur-xl focus-within:border-emerald-400 transition"
              >
                <input
                  type="text"
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder="Type your question here..."
                  className="w-full bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none pr-3"
                />

                {textInput.trim() ? (
                  <button
                    type="submit"
                    className="flex items-center justify-center w-10 h-10 rounded-full bg-emerald-500 hover:bg-emerald-400 text-[#060E1A] font-bold shadow-md transition"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={toggleCall}
                    disabled={isConnecting}
                    className={`flex items-center justify-center w-11 h-11 rounded-full shadow-lg transition-all duration-300 ${
                      isConnecting
                        ? 'bg-emerald-950 text-emerald-400'
                        : isCalling
                        ? 'bg-white text-emerald-800 shadow-[0_0_20px_rgba(255,255,255,0.7)]'
                        : 'bg-emerald-500 hover:bg-emerald-400 text-[#060E1A]'
                    }`}
                    title={isCalling ? 'End voice call' : 'Start voice call'}
                  >
                    {isConnecting ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : isCalling ? (
                      // Animated equalizer wave bars
                      <div className="flex items-center gap-[2.5px] h-4">
                        <span
                          className="w-[3px] bg-emerald-700 rounded-full animate-bounce"
                          style={{ height: `${Math.max(6, volume * 22)}px` }}
                        />
                        <span
                          className="w-[3px] bg-emerald-700 rounded-full animate-bounce delay-75"
                          style={{ height: `${Math.max(12, volume * 28)}px` }}
                        />
                        <span
                          className="w-[3px] bg-emerald-700 rounded-full animate-bounce delay-150"
                          style={{ height: `${Math.max(8, volume * 20)}px` }}
                        />
                        <span
                          className="w-[3px] bg-emerald-700 rounded-full animate-bounce delay-100"
                          style={{ height: `${Math.max(14, volume * 26)}px` }}
                        />
                      </div>
                    ) : (
                      <Mic className="w-5 h-5" />
                    )}
                  </button>
                )}
              </form>
            </div>

          </div>
        </div>
      )}
    </>
  );
}
