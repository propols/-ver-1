
import React, { useState, useCallback, useRef } from 'react';
import { quizQuestions, safetyGrades } from './data';
import { SafetyGrade } from './types';

// Sound Utility using Web Audio API
const useSoundEffects = () => {
  const audioCtxRef = useRef<AudioContext | null>(null);

  const initAudio = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
  };

  const playSound = useCallback((type: 'correct' | 'incorrect' | 'explanation' | 'select') => {
    initAudio();
    const ctx = audioCtxRef.current!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    const now = ctx.currentTime;
    
    if (type === 'correct') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.15);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.1, now + 0.05);
      gain.gain.linearRampToValueAtTime(0, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (type === 'incorrect') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.setValueAtTime(146.83, now + 0.1);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.1, now + 0.05);
      gain.gain.linearRampToValueAtTime(0, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (type === 'explanation') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1046.50, now);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.05, now + 0.01);
      gain.gain.linearRampToValueAtTime(0, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === 'select') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.02, now + 0.01);
      gain.gain.linearRampToValueAtTime(0, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.1);
    }
  }, []);

  return { playSound };
};

// Components
const ProgressBar = ({ current, total }: { current: number; total: number }) => (
  <div className="w-full bg-gray-200 rounded-full h-5 mb-8 shadow-inner relative overflow-hidden border border-gray-100">
    <div 
      className="bg-gradient-to-r from-[#1e3a8a] to-blue-500 h-full rounded-full transition-all duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)] shadow-[0_0_10px_rgba(30,58,138,0.3)] relative" 
      style={{ width: `${(current / total) * 100}%` }}
    >
      <div className="absolute inset-0 w-full h-full animate-shimmer" 
           style={{ 
             backgroundImage: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent)',
             backgroundSize: '200% 100%' 
           }}
      ></div>
    </div>
  </div>
);

const App: React.FC = () => {
  const [view, setView] = useState<'home' | 'quiz' | 'result' | 'review'>('home');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [answers, setAnswers] = useState<{ id: number; correct: boolean }[]>([]);
  const [showExplanation, setShowExplanation] = useState(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const { playSound } = useSoundEffects();

  const totalQuestions = quizQuestions.length;

  const goToHome = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (view === 'quiz' && currentIndex > 0) {
      if (!window.confirm('홈으로 돌아가시겠습니까? 진행 중인 데이터가 초기화됩니다.')) {
        return;
      }
    }
    
    setView('home');
    setCurrentIndex(0);
    setScore(0);
    setAnswers([]);
    setShowExplanation(false);
    setSelectedOption(null);
  };

  const goBack = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (view === 'quiz') {
      if (currentIndex > 0) {
        setCurrentIndex(prev => prev - 1);
        setShowExplanation(false);
        setSelectedOption(null);
      } else {
        goToHome();
      }
    } else if (view === 'result') {
      goToHome();
    } else if (view === 'review') {
      setView('result');
    }
  };

  const startQuiz = () => {
    setView('quiz');
    setCurrentIndex(0);
    setScore(0);
    setAnswers([]);
    setShowExplanation(false);
    setSelectedOption(null);
  };

  const handleOptionSelect = (index: number) => {
    if (showExplanation) return;
    
    setSelectedOption(index);
    const isCorrect = index === quizQuestions[currentIndex].answerIndex;
    
    if (isCorrect) {
      setScore(prev => prev + 5);
      playSound('correct');
      setTimeout(() => playSound('explanation'), 150);
    } else {
      playSound('incorrect');
    }
    
    setAnswers(prev => [...prev, { id: quizQuestions[currentIndex].id, correct: isCorrect }]);
    setShowExplanation(true);
  };

  const nextQuestion = () => {
    if (currentIndex < totalQuestions - 1) {
      setCurrentIndex(prev => prev + 1);
      setShowExplanation(false);
      setSelectedOption(null);
    } else {
      setView('result');
    }
  };

  const getGrade = (currentScore: number): SafetyGrade => {
    return safetyGrades.find(g => currentScore >= g.minScore && currentScore <= g.maxScore) || safetyGrades[safetyGrades.length - 1];
  };

  const wrongAnswers = quizQuestions.filter(q => {
    const ans = answers.find(a => a.id === q.id);
    return ans && !ans.correct;
  });

  const currentQuestion = quizQuestions[currentIndex];

  return (
    <div className="max-w-md mx-auto min-h-screen bg-gray-50 flex flex-col shadow-2xl overflow-hidden relative">
      <header className="bg-[#1e3a8a] text-white p-6 pt-10 pb-14 flex flex-col items-center justify-center relative shadow-lg z-20">
        {view !== 'home' && (
          <div className="absolute top-8 left-4 right-4 flex justify-between w-[92%] items-center">
            <button 
              onClick={goBack}
              className="bg-white/20 hover:bg-white/30 p-2.5 rounded-xl transition flex items-center gap-1 font-black text-sm active:scale-90"
            >
              ⬅️ 뒤로
            </button>
            <button 
              onClick={goToHome}
              className="bg-white/20 hover:bg-white/30 p-2.5 rounded-xl transition flex items-center gap-1 font-black text-sm active:scale-90"
            >
              🏠 홈으로
            </button>
          </div>
        )}
        <div className="text-4xl mb-2 animate-bounce">👮‍♂️🛡️</div>
        <h1 className="text-4xl font-black mb-1 tracking-tight text-center">보이스피싱 꼼짝마!</h1>
        <p className="text-blue-100 opacity-90 text-lg font-bold text-center">전국민 보이스피싱 예방 프로젝트</p>
        <div className="absolute -bottom-7 left-1/2 -translate-x-1/2 bg-yellow-400 text-blue-900 px-6 py-3 rounded-full font-black shadow-xl border-4 border-white text-lg z-30">
          {view === 'home' ? '시작해볼까요? 👇' : view === 'result' ? '분석 완료! 📊' : `문제 ${currentIndex + 1} / ${totalQuestions}`}
        </div>
      </header>

      <main className="flex-1 p-6 pt-16 overflow-y-auto">
        {view === 'home' && (
          <div className="text-center animate-fadeIn flex flex-col justify-start">
            <div className="bg-white p-8 rounded-[2.5rem] shadow-md mb-6 border-b-8 border-gray-200">
              <div className="text-6xl mb-4">📱💸❌</div>
              <p className="text-2xl text-gray-800 leading-snug mb-6 font-bold">
                날로 진화하는 <span className="text-red-600">사기 수법</span>,<br/>
                나는 과연 얼마나 안전할까?
              </p>
              <p className="text-gray-500 font-medium">실제 발생한 20가지 사례로 확인하세요!</p>
            </div>
            
            <button 
              onClick={startQuiz}
              className="w-full bg-[#1e3a8a] text-white font-black py-6 rounded-3xl shadow-xl hover:bg-blue-800 transition transform active:scale-95 text-2xl mb-6"
            >
              내 안전지수 측정하기
            </button>

            <div className="bg-blue-50 p-5 rounded-[2rem] flex items-center justify-center gap-3 text-[#1e3a8a] font-black text-xl shadow-inner border-2 border-blue-100">
              <span className="text-2xl">📞</span>
              <span>신고대응센터 1394</span>
            </div>
          </div>
        )}

        {view === 'quiz' && (
          <div className="animate-fadeIn pb-10">
            <ProgressBar current={currentIndex + 1} total={totalQuestions} />
            
            <div className="bg-white rounded-[2rem] p-8 shadow-lg mb-8 border-l-[12px] border-blue-600">
              <div className="flex items-center gap-2 mb-4">
                <span className="bg-blue-100 text-blue-800 text-sm font-black px-4 py-1.5 rounded-full ring-2 ring-blue-200">
                  {currentQuestion.type}
                </span>
              </div>
              <p className="text-xl font-black text-gray-800 leading-relaxed">
                {currentQuestion.scenario}
              </p>
            </div>

            <div className="space-y-4">
              {currentQuestion.options.map((option, idx) => (
                <button
                  key={idx}
                  onClick={() => handleOptionSelect(idx)}
                  disabled={showExplanation}
                  className={`w-full text-left p-5 rounded-[1.5rem] border-4 transition-all flex items-center gap-4 ${
                    showExplanation 
                      ? idx === currentQuestion.answerIndex 
                        ? 'border-green-500 bg-green-50 text-green-900 shadow-[0_0_15px_rgba(34,197,94,0.3)]'
                        : selectedOption === idx 
                          ? 'border-red-500 bg-red-50 text-red-900 shadow-[0_0_15px_rgba(239,68,68,0.3)]'
                          : 'border-gray-200 opacity-40 scale-95'
                      : 'border-gray-100 bg-white hover:border-blue-400 active:bg-blue-50 shadow-sm hover:scale-[1.02]'
                  }`}
                >
                  <span className={`flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-full font-black text-xl transition-colors duration-300 ${
                    showExplanation && idx === currentQuestion.answerIndex 
                      ? 'bg-green-500 text-white' 
                      : 'bg-gray-200 text-gray-700'
                  }`}>
                    {idx + 1}
                  </span>
                  <span className="font-bold text-lg leading-tight">{option}</span>
                </button>
              ))}
            </div>

            {showExplanation && (
              <div className="mt-8 animate-slideUp">
                <div className={`p-6 rounded-[2rem] shadow-inner ${selectedOption === currentQuestion.answerIndex ? 'bg-green-100' : 'bg-red-100'}`}>
                   <h3 className={`font-black text-xl mb-3 flex items-center gap-2 ${selectedOption === currentQuestion.answerIndex ? 'text-green-800' : 'text-red-800'}`}>
                    {selectedOption === currentQuestion.answerIndex ? '✅ 정답입니다! (+5)' : '❌ 오답입니다! (0)'}
                   </h3>
                   <div className="bg-white p-4 rounded-2xl border-2 border-white/50 text-gray-800 text-lg leading-relaxed mb-4 shadow-sm">
                    <span className="font-black text-blue-800 block mb-2 underline decoration-blue-200 decoration-4">💡 전문가 해설</span>
                    {currentQuestion.explanation}
                   </div>
                   <div className="bg-black/5 p-3 rounded-xl text-base text-gray-600 font-bold italic">
                    <span className="text-red-600">⚠️ 조심하세요!</span> {currentQuestion.wrongPoint}
                   </div>
                </div>
                <button 
                  onClick={nextQuestion}
                  className="w-full mt-6 bg-gray-900 text-white font-black py-5 rounded-2xl shadow-xl text-xl transition active:scale-95 animate-pulse-subtle"
                >
                  {currentIndex === totalQuestions - 1 ? '전체 결과 보기 🏁' : '다음 단계로 이동 ➡️'}
                </button>
              </div>
            )}
          </div>
        )}

        {view === 'result' && (
          <div className="text-center animate-fadeIn">
            <div className="bg-white p-10 rounded-[3rem] shadow-2xl mb-8 relative overflow-hidden border-b-[12px] border-gray-100">
              <div className="absolute top-0 left-0 w-full h-3 bg-gradient-to-r from-blue-500 via-purple-500 to-red-500"></div>
              <p className="text-gray-400 text-lg font-black uppercase tracking-widest mb-2">보안 안전지수</p>
              <h2 className="text-8xl font-black text-blue-900 mb-2 drop-shadow-md">{score}</h2>
              <p className="text-gray-400 text-xl font-bold mb-8">점</p>
              
              <div className={`text-4xl font-black mb-6 px-4 py-2 rounded-2xl inline-block bg-gray-50 shadow-sm ${getGrade(score).color}`}>
                {getGrade(score).title} 🏆
              </div>
              
              <div className="bg-gray-50 p-6 rounded-[2rem] text-lg text-gray-700 leading-relaxed text-left border-2 border-gray-100">
                <span className="font-black text-blue-900 text-xl block mb-3">📢 맞춤 처방전</span>
                {getGrade(score).advice}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 mb-8">
              <button 
                onClick={() => setView('review')}
                className="bg-[#1e3a8a] text-white font-black py-6 rounded-3xl shadow-xl hover:bg-blue-800 text-2xl transition active:scale-95"
              >
                🔍 오답 복습하기
              </button>
              <button 
                onClick={startQuiz}
                className="bg-gray-200 text-gray-800 font-black py-5 rounded-3xl shadow-md hover:bg-gray-300 text-xl transition active:scale-95"
              >
                🔄 다시 측정하기
              </button>
              <button 
                onClick={goToHome}
                className="text-blue-800 font-black text-lg py-2 underline underline-offset-4 active:opacity-60"
              >
                🏠 처음 화면으로 돌아가기
              </button>
            </div>
          </div>
        )}

        {view === 'review' && (
          <div className="animate-fadeIn pb-24">
            <h2 className="text-3xl font-black mb-8 flex items-center gap-3">
              <span className="bg-red-600 text-white p-2 rounded-xl text-2xl">📝</span> 오답 완벽 정리
            </h2>
            
            {wrongAnswers.length === 0 ? (
              <div className="text-center py-32">
                <div className="text-7xl mb-6">🎉</div>
                <p className="text-2xl text-gray-800 font-black">틀린 문제가 없습니다!</p>
                <p className="text-gray-500 mt-2 font-bold">당신은 진정한 보안 전문가입니다.</p>
                <button onClick={() => setView('result')} className="mt-8 text-blue-700 font-black text-xl underline underline-offset-8 decoration-4">결과로 돌아가기</button>
              </div>
            ) : (
              <div className="space-y-8">
                {wrongAnswers.map((q) => (
                  <div key={q.id} className="bg-white p-6 sm:p-8 rounded-[2.5rem] shadow-lg border-t-8 border-red-500 h-auto overflow-visible">
                    <div className="flex justify-between items-center mb-4">
                      <span className="text-xs sm:text-sm bg-gray-100 px-3 py-1 rounded-full font-black text-gray-500">{q.type}</span>
                      <span className="text-red-600 text-lg font-black">사례 {q.id}</span>
                    </div>
                    <p className="text-lg sm:text-xl font-bold text-gray-900 mb-6 leading-relaxed">
                      {q.scenario}
                    </p>
                    <div className="bg-red-50 p-5 sm:p-6 rounded-2xl border-2 border-red-100 flex flex-col gap-2">
                      <p className="text-lg text-red-900 font-black">📍 반드시 기억하세요!</p>
                      <p className="text-base sm:text-lg text-red-800 leading-relaxed font-medium">{q.explanation}</p>
                      <div className="mt-2 pt-3 border-t border-red-200">
                        <p className="text-sm sm:text-base text-gray-600 font-black italic break-words whitespace-normal">
                          <span className="text-red-600">⚠️ 핵심 주의점:</span> {q.wrongPoint}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
                <div className="flex flex-col gap-3 sticky bottom-4 z-40 bg-gray-50/80 backdrop-blur-sm p-2 rounded-3xl">
                  <button 
                    onClick={() => setView('result')}
                    className="w-full bg-gray-900 text-white font-black py-6 rounded-3xl shadow-2xl text-2xl transition active:scale-95"
                  >
                    학습 완료! 돌아가기
                  </button>
                  <button 
                    onClick={goToHome}
                    className="w-full bg-white border-4 border-gray-900 text-gray-900 font-black py-4 rounded-3xl text-xl transition active:scale-95"
                  >
                    🏠 홈으로 가기
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="p-4 bg-[#1e3a8a] text-center text-lg text-blue-50 font-black tracking-tight mt-auto">
        2026 보이스피싱 꼼짝마! <br/>
        <span className="text-yellow-400 text-base">동해경찰서 범죄예방대응과</span>
      </footer>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(15px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        @keyframes pulse-subtle {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.95; transform: scale(0.99); }
        }
        .animate-fadeIn { animation: fadeIn 0.5s cubic-bezier(0.16, 1, 0.3, 1); }
        .animate-slideUp { animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1); }
        .animate-shimmer { animation: shimmer 2.5s infinite linear; }
        .animate-pulse-subtle { animation: pulse-subtle 2s infinite ease-in-out; }
      `}</style>
    </div>
  );
};

export default App;
