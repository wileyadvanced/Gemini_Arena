import { useState } from 'react';
import axios from 'axios';
import { Swords, Zap, Award, Coins, AlertCircle } from 'lucide-react';
import confetti from 'canvas-confetti';

const API_BASE = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' 
  ? 'http://127.0.0.1:8080' 
  : '';

interface ModelResult {
  id: string;
  name: string;
  answer: string;
  latency_ms: number;
  cost_per_m_input: number;
  error?: boolean;
}

export default function App() {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<ModelResult[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [winnerIndex, setWinnerIndex] = useState<number | null>(null);

  const handleBattle = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    setResults([]);
    setRevealed(false);
    setWinnerIndex(null);

    try {
      const res = await axios.post(`${API_BASE}/battle`, { prompt });
      
      if (res.data && res.data.results) {
        // Robust Fisher-Yates Shuffle
        const shuffled = [...res.data.results];
        for (let i = shuffled.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        setResults(shuffled);
      } else {
        console.error("No results returned:", res.data);
        // Optional: Show error state in UI
      }
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  const handleVote = (index: number) => {
    setWinnerIndex(index);
    setRevealed(true);
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 }
    });
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-8 flex flex-col items-center">
      <header className="mb-12 text-center max-w-2xl">
        <div className="inline-flex items-center justify-center p-3 bg-indigo-500/20 rounded-full mb-4 ring-1 ring-indigo-500/50">
          <Swords className="w-8 h-8 text-indigo-400" />
        </div>
        <h1 className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400 mb-4">
          Gemini Smart Router Arena
        </h1>
        <p className="text-slate-400 text-lg">
          Test your intuition. Can you tell the difference between the <strong>$3.50</strong> model and the <strong>$0.07</strong> model?
        </p>
      </header>

      <div className="w-full max-w-3xl mb-12">
        <div className="relative">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Enter a task (e.g., 'Summarize this theory', 'Write a python script', 'Explain quantum physics to a 5yo')..."
            className="w-full bg-slate-800 border border-slate-700 rounded-2xl p-6 text-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none h-40 shadow-2xl transition-all"
          />
          <button
            onClick={handleBattle}
            disabled={loading || !prompt.trim()}
            className="absolute bottom-4 right-4 bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-2 rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {loading ? <Zap className="animate-spin" /> : <Swords className="w-4 h-4" />}
            {loading ? 'Fighting...' : 'Start Battle'}
          </button>
        </div>
      </div>

      {/* Battle Arena */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-7xl">
        {loading && [1, 2, 3].map(i => (
          <div key={i} className="h-96 bg-slate-800/50 rounded-3xl animate-pulse border border-slate-700 flex items-center justify-center">
            <div className="text-slate-600 font-mono">Model Generating...</div>
          </div>
        ))}

        {!loading && results.map((model, index) => (
          <div 
            key={index} 
            className={`relative bg-slate-800 rounded-3xl border transition-all duration-500 flex flex-col
              ${revealed && index === winnerIndex ? 'border-green-500 ring-4 ring-green-500/20 shadow-green-900/50 shadow-2xl scale-105 z-10' : 'border-slate-700 hover:border-slate-600'}
              ${revealed && index !== winnerIndex ? 'opacity-50 grayscale' : ''}
            `}
          >
            {/* Header (Hidden until reveal) */}
            <div className={`p-4 border-b border-slate-700 flex justify-between items-center ${revealed ? 'bg-slate-900/50' : 'bg-slate-800'}`}>
              {revealed ? (
                <div>
                  <h3 className="font-bold text-lg text-white">{model.name}</h3>
                  <div className="flex gap-3 text-xs mt-1">
                    <span className="flex items-center gap-1 text-emerald-400">
                      <Coins className="w-3 h-3" /> ${model.cost_per_m_input}/1M
                    </span>
                    <span className="flex items-center gap-1 text-amber-400">
                      <Zap className="w-3 h-3" /> {model.latency_ms}ms
                    </span>
                  </div>
                </div>
              ) : (
                <h3 className="font-bold text-lg text-slate-400 tracking-widest">MODEL {String.fromCharCode(65 + index)}</h3>
              )}
              
              {revealed && index === winnerIndex && (
                <div className="bg-green-500 text-slate-900 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                  <Award className="w-3 h-3" /> WINNER
                </div>
              )}
            </div>

            {/* Content */}
            <div className="p-6 flex-grow overflow-y-auto max-h-[500px] text-slate-300 leading-relaxed whitespace-pre-wrap font-mono text-sm custom-scrollbar">
              {model.error ? (
                <div className="text-red-400 flex items-center gap-2">
                  <AlertCircle /> Failed to generate
                </div>
              ) : model.answer}
            </div>

            {/* Footer / Vote Button */}
            {!revealed && (
              <div className="p-4 border-t border-slate-700 bg-slate-800/50">
                <button
                  onClick={() => handleVote(index)}
                  className="w-full bg-slate-700 hover:bg-indigo-600 hover:text-white text-slate-300 py-3 rounded-xl font-bold transition-all uppercase tracking-wider text-sm"
                >
                  Vote for Model {String.fromCharCode(65 + index)}
                </button>
              </div>
            )}
            
            {/* Post-Reveal Insight */}
            {revealed && (
              <div className="p-4 border-t border-slate-700 bg-slate-900/50 text-xs text-center text-slate-500">
                {model.id.includes('flash') 
                  ? "Router Win! You picked the cheap/fast model." 
                  : "Expert Win! You needed the high-IQ model."}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
