import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Settings, 
  Volume2, 
  VolumeX, 
  Check, 
  Trash2, 
  Plus, 
  Info, 
  Flame, 
  Coffee, 
  Sparkles, 
  Trophy,
  History,
  Activity,
  ChevronDown,
  Clock,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type Mode = 'focus' | 'shortBreak' | 'longBreak';

interface Task {
  id: string;
  text: string;
  completed: boolean;
  pomodoros: number; // completed counts
}

interface SessionLog {
  id: string;
  type: Mode;
  duration: number; // in minutes
  timestamp: string;
  task: string;
}

interface TimerSettings {
  focusTime: number;
  shortBreakTime: number;
  longBreakTime: number;
  autoStartBreaks: boolean;
  autoStartPomodoros: boolean;
  muted: boolean;
}

export default function App() {
  // --- Persistent Storage State ---
  const [settings, setSettings] = useState<TimerSettings>(() => {
    try {
      const saved = localStorage.getItem('pomo_settings');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return {
      focusTime: 25,
      shortBreakTime: 5,
      longBreakTime: 15,
      autoStartBreaks: false,
      autoStartPomodoros: false,
      muted: false
    };
  });

  const [tasks, setTasks] = useState<Task[]>(() => {
    try {
      const saved = localStorage.getItem('pomo_tasks');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return [
      { id: '1', text: 'Structure design parameters', completed: false, pomodoros: 0 },
      { id: '2', text: 'Implement visual components', completed: true, pomodoros: 1 },
      { id: '3', text: 'Refine micro-interactions', completed: false, pomodoros: 0 }
    ];
  });

  const [activeTaskId, setActiveTaskId] = useState<string | null>(() => {
    try {
      const saved = localStorage.getItem('pomo_active_task_id');
      if (saved) return saved;
    } catch (e) {}
    return '1';
  });

  const [sessionLogs, setSessionLogs] = useState<SessionLog[]>(() => {
    try {
      const saved = localStorage.getItem('pomo_logs');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return [
      { 
        id: 'mock-1', 
        type: 'focus', 
        duration: 25, 
        timestamp: '10:15 AM', 
        task: 'Configure styling foundations' 
      }
    ];
  });

  // --- Core Timer State ---
  const [activeMode, setActiveMode] = useState<Mode>('focus');
  const [timeLeft, setTimeLeft] = useState<number>(settings.focusTime * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  
  // Custom task inputs
  const [newTaskInput, setNewTaskInput] = useState<string>('');

  // Save changes to localStorage
  useEffect(() => {
    localStorage.setItem('pomo_settings', JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem('pomo_tasks', JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    if (activeTaskId) {
      localStorage.setItem('pomo_active_task_id', activeTaskId);
    } else {
      localStorage.removeItem('pomo_active_task_id');
    }
  }, [activeTaskId]);

  useEffect(() => {
    localStorage.setItem('pomo_logs', JSON.stringify(sessionLogs));
  }, [sessionLogs]);

  // Audio synthesizers for notification alerts (No external files)
  const playSoundEffect = (type: 'beep' | 'success' | 'click') => {
    if (settings.muted) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      
      if (type === 'success') {
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gainNode = ctx.createGain();

        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
        osc1.frequency.setValueAtTime(659.25, ctx.currentTime + 0.12); // E5
        osc1.frequency.setValueAtTime(783.99, ctx.currentTime + 0.24); // G5
        osc1.frequency.setValueAtTime(1046.50, ctx.currentTime + 0.36); // C6

        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(261.63, ctx.currentTime); // C4
        osc2.frequency.setValueAtTime(329.63, ctx.currentTime + 0.12); // E4

        gainNode.gain.setValueAtTime(0.12, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);

        osc1.connect(gainNode);
        osc2.connect(gainNode);
        gainNode.connect(ctx.destination);

        osc1.start();
        osc2.start();
        osc1.stop(ctx.currentTime + 0.7);
        osc2.stop(ctx.currentTime + 0.7);
      } else if (type === 'beep') {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(440.00, ctx.currentTime); // A4
        osc.frequency.setValueAtTime(349.23, ctx.currentTime + 0.14); // F4

        gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);

        osc.start();
        osc.stop(ctx.currentTime + 0.3);
      } else if (type === 'click') {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(600.00, ctx.currentTime);

        gainNode.gain.setValueAtTime(0.04, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);

        osc.start();
        osc.stop(ctx.currentTime + 0.04);
      }
    } catch (_) {
      console.warn('Audio Context initial interaction is restricted by browser policy.');
    }
  };

  // Switch Active timer values based on modes
  const getModeDurationInSeconds = (mode: Mode): number => {
    switch (mode) {
      case 'focus': return settings.focusTime * 60;
      case 'shortBreak': return settings.shortBreakTime * 60;
      case 'longBreak': return settings.longBreakTime * 60;
    }
  };

  // Listen to outer mode trigger configuration changes
  useEffect(() => {
    if (!isRunning) {
      setTimeLeft(getModeDurationInSeconds(activeMode));
    }
  }, [settings.focusTime, settings.shortBreakTime, settings.longBreakTime, activeMode]);

  // Main Timer Countdown loop
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isRunning) {
      interval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            handleTimerComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRunning, activeMode]);

  // Handle countdown complete
  const handleTimerComplete = () => {
    setIsRunning(false);
    playSoundEffect('success');

    const formattedTimestamp = new Date().toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });

    const activeTask = tasks.find(t => t.id === activeTaskId);
    const activeText = activeTask ? activeTask.text : 'Unspecified task';

    // Log completion
    const newSessionObject: SessionLog = {
      id: Math.random().toString(36).substring(2, 9),
      type: activeMode,
      duration: activeMode === 'focus' ? settings.focusTime : activeMode === 'shortBreak' ? settings.shortBreakTime : settings.longBreakTime,
      timestamp: formattedTimestamp,
      task: activeMode === 'focus' ? activeText : 'Relaxation break'
    };

    setSessionLogs(prev => [newSessionObject, ...prev]);

    if (activeMode === 'focus') {
      // Increment focus count in active task
      if (activeTaskId) {
        setTasks(prev => prev.map(t => 
          t.id === activeTaskId ? { ...t, pomodoros: t.pomodoros + 1 } : t
        ));
      }

      // Automatically switch to short break or long break based on logs
      const completedFocusLogs = sessionLogs.filter(log => log.type === 'focus').length + 1;
      const goesToLongBreak = completedFocusLogs % 4 === 0;
      const nextMode = goesToLongBreak ? 'longBreak' : 'shortBreak';
      
      setActiveMode(nextMode);
      setTimeLeft(getModeDurationInSeconds(nextMode));
      if (settings.autoStartBreaks) {
        setIsRunning(true);
      }
    } else {
      // Break over, go back to Focus
      setActiveMode('focus');
      setTimeLeft(getModeDurationInSeconds('focus'));
      if (settings.autoStartPomodoros) {
        setIsRunning(true);
      }
    }
  };

  // Browser level document title update for high visual convenience
  useEffect(() => {
    const minSuffix = Math.floor(timeLeft / 60);
    const secSuffix = timeLeft % 60;
    const formatted = `${String(minSuffix).padStart(2, '0')}:${String(secSuffix).padStart(2, '0')}`;
    const modeLabel = activeMode === 'focus' ? 'Focus' : activeMode === 'shortBreak' ? 'Short' : 'Long';
    
    if (isRunning) {
      document.title = `(${formatted}) ${modeLabel} | Pomodoro`;
    } else {
      document.title = 'Minimalist Pomodoro';
    }
  }, [timeLeft, isRunning, activeMode]);

  // Action Triggers
  const handleStartPause = () => {
    playSoundEffect('click');
    setIsRunning(!isRunning);
  };

  const handleRestart = () => {
    playSoundEffect('beep');
    setIsRunning(false);
    setTimeLeft(getModeDurationInSeconds(activeMode));
  };

  const handleModeChange = (mode: Mode) => {
    playSoundEffect('click');
    setIsRunning(false);
    setActiveMode(mode);
    setTimeLeft(getModeDurationInSeconds(mode));
  };

  // Task Handlers
  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskInput.trim()) return;
    const newTask: Task = {
      id: Math.random().toString(36).substring(2, 9),
      text: newTaskInput.trim(),
      completed: false,
      pomodoros: 0
    };
    setTasks(prev => [...prev, newTask]);
    // Auto-select if no current active task
    if (!activeTaskId) {
      setActiveTaskId(newTask.id);
    }
    setNewTaskInput('');
    playSoundEffect('click');
  };

  const toggleTaskCompleted = (id: string) => {
    playSoundEffect('click');
    setTasks(prev => prev.map(t => 
      t.id === id ? { ...t, completed: !t.completed } : t
    ));
  };

  const deleteTask = (id: string) => {
    playSoundEffect('beep');
    setTasks(prev => prev.filter(t => t.id !== id));
    if (activeTaskId === id) {
      setActiveTaskId(null);
    }
  };

  // Setting sliders updater helper
  const handleSettingTimeChange = (key: 'focusTime' | 'shortBreakTime' | 'longBreakTime', val: number) => {
    setSettings(prev => ({
      ...prev,
      [key]: val
    }));
  };

  // Formatted state variables
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  
  const totalDuration = getModeDurationInSeconds(activeMode);
  const progressRatio = totalDuration > 0 ? (totalDuration - timeLeft) / totalDuration : 0;
  
  // Theme highlights mapping
  const modeTheme = {
    focus: {
      accent: 'rose-500',
      accentBg: 'bg-rose-500/10',
      accentText: 'text-rose-400',
      accentBorder: 'border-rose-500/20',
      accentGlow: 'shadow-[0_0_24px_rgba(244,63,94,0.15)]',
      accentRing: 'stroke-rose-500',
      trailRing: 'stroke-rose-950/30'
    },
    shortBreak: {
      accent: 'emerald-500',
      accentBg: 'bg-emerald-500/10',
      accentText: 'text-emerald-400',
      accentBorder: 'border-emerald-500/20',
      accentGlow: 'shadow-[0_0_24px_rgba(16,185,129,0.15)]',
      accentRing: 'stroke-emerald-400',
      trailRing: 'stroke-emerald-950/30'
    },
    longBreak: {
      accent: 'cyan-500',
      accentBg: 'bg-cyan-500/10',
      accentText: 'text-cyan-400',
      accentBorder: 'border-cyan-500/20',
      accentGlow: 'shadow-[0_0_24px_rgba(6,182,212,0.15)]',
      accentRing: 'stroke-cyan-400',
      trailRing: 'stroke-cyan-950/30'
    }
  }[activeMode];

  // Quick stats computed
  const totalFocusedMinutes = sessionLogs
    .filter(log => log.type === 'focus')
    .reduce((acc, curr) => acc + curr.duration, 0);

  const activeTaskObj = tasks.find(t => t.id === activeTaskId);

  return (
    <div className="relative min-h-screen radial-dots flex flex-col items-center justify-between py-8 px-4 text-zinc-100 select-none antialiased">
      
      {/* Background Decorative Mesh Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[480px] h-[480px] rounded-full bg-linear-to-tr from-cyan-500/5 via-violet-500/5 to-rose-500/5 blur-3xl pointer-events-none" />

      {/* --- Top Nav / Header --- */}
      <header className="relative z-10 w-full max-w-xl flex items-center justify-between px-2">
        <div className="flex items-center gap-2.5">
          <div className={`p-1.5 rounded-lg ${modeTheme.accentBg} ${modeTheme.accentBorder} border transition-colors duration-500`}>
            <Clock className={`w-5 h-5 ${modeTheme.accentText}`} />
          </div>
          <div>
            <h1 className="text-sm font-display font-semibold tracking-wider uppercase text-zinc-300">
              Focus.pomo
            </h1>
            <p className="text-[10px] text-zinc-500 font-mono">FLOW PROTOCOL</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {/* Mute toggler */}
          <button 
            onClick={() => {
              const updatedMuted = !settings.muted;
              setSettings(prev => ({ ...prev, muted: updatedMuted }));
              playSoundEffect('click');
            }}
            className="p-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/60 transition-all rounded-lg border border-transparent hover:border-zinc-800"
            title={settings.muted ? 'Unmute Session' : 'Mute Session'}
          >
            {settings.muted ? (
              <VolumeX className="w-4.5 h-4.5 text-zinc-500" />
            ) : (
              <Volume2 className="w-4.5 h-4.5 text-emerald-400" />
            )}
          </button>

          {/* History trigger */}
          <button 
            onClick={() => {
              setIsHistoryOpen(true);
              playSoundEffect('click');
            }}
            className="p-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/60 transition-all rounded-lg border border-transparent hover:border-zinc-800"
            title="Session Log"
          >
            <History className="w-4.5 h-4.5" />
          </button>

          {/* Settings trigger */}
          <button 
            onClick={() => {
              setIsSettingsOpen(true);
              playSoundEffect('click');
            }}
            className="p-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/60 transition-all rounded-lg border border-transparent hover:border-zinc-800"
            title="Configuration"
          >
            <Settings className="w-4.5 h-4.5" />
          </button>
        </div>
      </header>

      {/* --- Main Console Card --- */}
      <main className="relative z-10 my-auto flex flex-col items-center justify-center w-full max-w-xl">
        
        {/* State Toggle pill group */}
        <div className="p-1 mb-8 bg-zinc-950/60 border border-zinc-900/85 rounded-full flex gap-1 shadow-2xl backdrop-blur-md">
          <button
            onClick={() => handleModeChange('focus')}
            className={`px-4.5 py-1.5 text-xs font-medium font-sans uppercase tracking-wider rounded-full transition-all duration-300 ${
              activeMode === 'focus' 
                ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30' 
                : 'text-zinc-500 hover:text-zinc-300 border border-transparent'
            }`}
          >
            Focus
          </button>
          <button
            onClick={() => handleModeChange('shortBreak')}
            className={`px-4.5 py-1.5 text-xs font-medium font-sans uppercase tracking-wider rounded-full transition-all duration-300 ${
              activeMode === 'shortBreak' 
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30' 
                : 'text-zinc-500 hover:text-zinc-300 border border-transparent'
            }`}
          >
            Short Break
          </button>
          <button
            onClick={() => handleModeChange('longBreak')}
            className={`px-4.5 py-1.5 text-xs font-medium font-sans uppercase tracking-wider rounded-full transition-all duration-300 ${
              activeMode === 'longBreak' 
                ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30' 
                : 'text-zinc-500 hover:text-zinc-300 border border-transparent'
            }`}
          >
            Long Break
          </button>
        </div>

        {/* Circular Dial and Display */}
        <div className="relative flex items-center justify-center w-72 h-72 sm:w-80 sm:h-80 mb-6">
          
          {/* Progress Ring Background */}
          <div className="absolute inset-0 rounded-full border border-zinc-900/40 shadow-inner" />
          
          {/* Animated SVG Circle */}
          <svg className="w-full h-full -rotate-90">
            <circle
              cx="50%"
              cy="50%"
              r="46%"
              className={`fill-none stroke-3 ${modeTheme.trailRing} transition-colors duration-500`}
            />
            <motion.circle
              cx="50%"
              cy="50%"
              r="46%"
              className={`fill-none stroke-4 ${modeTheme.accentRing} transition-colors duration-500`}
              strokeLinecap="round"
              strokeDasharray="290%"
              initial={{ strokeDashoffset: '0%' }}
              animate={{ 
                strokeDashoffset: `${progressRatio * 290}%` 
              }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
            />
          </svg>

          {/* Central digital panel */}
          <div className={`absolute inset-3.5 bg-zinc-950/85 ${modeTheme.accentGlow} border border-zinc-900/60 rounded-full flex flex-col items-center justify-center backdrop-blur-xl transition-all duration-500`}>
            
            {/* Session Indicator */}
            <div className="flex items-center gap-1.5 mb-1.5">
              <span className={`w-1.5 h-1.5 rounded-full ${isRunning ? 'animate-pulse bg-' + modeTheme.accent : 'bg-zinc-600'}`} />
              <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-mono">
                {activeMode === 'focus' ? 'DEDICATED STAGE' : 'RESTORATION'}
              </span>
            </div>

            {/* Time Characters */}
            <div className="relative select-text flex items-center justify-center font-display font-light text-5xl sm:text-6xl text-white tracking-tighter">
              <span>{String(minutes).padStart(2, '0')}</span>
              <span className={`mx-0.5 text-zinc-600 ${isRunning ? 'animate-pulse' : ''}`}>:</span>
              <span>{String(seconds).padStart(2, '0')}</span>
            </div>

            {/* Inline Active Focus Task Display */}
            <div className="mt-4 px-6 w-full max-w-[200px] text-center">
              {activeMode === 'focus' ? (
                <div>
                  <span className="text-[10px] text-zinc-500 block uppercase tracking-wide font-mono mb-1">
                    TARGET TASK
                  </span>
                  <p className="text-xs font-medium text-zinc-300 truncate" title={activeTaskObj ? activeTaskObj.text : 'No active task selected'}>
                    {activeTaskObj ? activeTaskObj.text : 'Select or add a task below'}
                  </p>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-1.5 text-emerald-400">
                  <Coffee className="w-3.5 h-3.5 animate-bounce" />
                  <span className="text-xs font-medium tracking-wide">Take a breath</span>
                </div>
              )}
            </div>

          </div>
        </div>

        {/* --- Primary Controls Row --- */}
        <div className="flex items-center justify-center gap-7 mb-7">
          {/* Reset Action */}
          <button
            onClick={handleRestart}
            className="group flex items-center justify-center w-11 h-11 bg-zinc-900/50 hover:bg-zinc-900 text-zinc-400 hover:text-rose-400 border border-zinc-800 hover:border-zinc-700 transition-all duration-300 rounded-full cursor-pointer"
            title="Reset Countdown"
          >
            <RotateCcw className="w-4.5 h-4.5 group-hover:rotate-45 transition-transform duration-300" />
          </button>

          {/* Action Trigger Dial */}
          <button
            onClick={handleStartPause}
            className={`relative flex items-center justify-center w-20 h-20 rounded-full transition-all duration-500 shadow-2xl cursor-pointer ${
              isRunning 
                ? 'bg-zinc-900/80 text-white border border-zinc-700/50 hover:border-zinc-600' 
                : `bg-zinc-100 hover:bg-white text-zinc-950 hover:shadow-[0_0_30px_rgba(255,255,255,0.25)]`
            }`}
          >
            <AnimatePresence mode="wait">
              {isRunning ? (
                <motion.div
                  key="pause"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ duration: 0.15 }}
                >
                  <Pause className="w-8 h-8 fill-white" />
                </motion.div>
              ) : (
                <motion.div
                  key="play"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ duration: 0.15 }}
                >
                  <Play className="w-8 h-8 fill-zinc-950 ml-1" />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Glowing active outline */}
            {isRunning && (
              <span className={`absolute -inset-1.5 rounded-full border border-${modeTheme.accent}/50 ${modeTheme.accentBg} animate-ping duration-2000 pointer-events-none opacity-40`} />
            )}
          </button>

          {/* Simple Info trigger */}
          <div className="relative group">
            <button
              className="flex items-center justify-center w-11 h-11 bg-zinc-900/50 text-zinc-500 hover:text-zinc-300 border border-zinc-800 transition-all rounded-full"
              title="Methodology Info"
            >
              <Info className="w-4.5 h-4.5" />
            </button>
            
            {/* Tooltip detail */}
            <div className="absolute bottom-14 right-1/2 translate-x-1/2 w-64 p-3 bg-zinc-950 border border-zinc-800 rounded-xl shadow-2xl opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 pointer-events-none transition-all duration-300 text-left z-20">
              <h4 className="text-xs font-semibold text-zinc-200 mb-1">State Logic Rule:</h4>
              <p className="text-[10.5px] leading-relaxed text-zinc-400">
                Work uninterrupted for 25 mins (1 Pomodoro), rest for 5 mins. Take a longer restful cycle of 15 mins every 4 Pomodoro ticks.
              </p>
            </div>
          </div>
        </div>

        {/* --- Task Board Module --- */}
        <section className="w-full bg-zinc-950/45 border border-zinc-900/90 rounded-2xl p-5 mb-4 shadow-2xl backdrop-blur-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-rose-400" />
              <h3 className="text-xs font-semibold tracking-wider uppercase text-zinc-400">
                Task Protocol ({tasks.length})
              </h3>
            </div>
            
            {/* Mini streak marker */}
            <div className="flex items-center gap-1 text-[11px] text-zinc-400 px-2.5 py-1 bg-zinc-900/50 border border-zinc-800 rounded-full font-mono">
              <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500/20" />
              <span>{sessionLogs.filter(l => l.type === 'focus').length} Focus cycles today</span>
            </div>
          </div>

          {/* Individual Tasks */}
          <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
            <AnimatePresence initial={false}>
              {tasks.map((task) => {
                const isActive = task.id === activeTaskId;
                return (
                  <motion.div
                    key={task.id}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                      isActive 
                        ? 'bg-zinc-900/40 border-zinc-700/80' 
                        : 'bg-zinc-950/30 border-zinc-900 hover:border-zinc-800'
                    }`}
                    onClick={() => {
                      if (!task.completed) {
                        setActiveTaskId(task.id);
                        playSoundEffect('click');
                      }
                    }}
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      {/* Check mark button */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleTaskCompleted(task.id);
                        }}
                        className={`flex items-center justify-center w-5 h-5 rounded-md border transition-all ${
                          task.completed 
                            ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' 
                            : 'border-zinc-700 text-transparent hover:border-zinc-500'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>

                      <span className={`text-xs font-medium truncate ${task.completed ? 'text-zinc-600 line-through' : 'text-zinc-200'}`}>
                        {task.text}
                      </span>
                    </div>

                    <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
                      {/* Session Count tag */}
                      {task.pomodoros > 0 && (
                        <div className="flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-rose-500/10 border border-rose-500/20 text-rose-400 font-mono text-[9px]">
                          <Sparkles className="w-2.5 h-2.5 fill-rose-400/20" />
                          <span>{task.pomodoros}</span>
                        </div>
                      )}

                      {/* Delete */}
                      <button
                        onClick={() => deleteTask(task.id)}
                        className="p-1 text-zinc-500 hover:text-rose-400 rounded-md hover:bg-zinc-900/60 transition-all"
                        title="Remove Task"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>

            {tasks.length === 0 && (
              <div className="text-center py-6 text-xs text-zinc-600">
                Perfect! No pending tasks remaining. Add one to focus.
              </div>
            )}
          </div>

          {/* Append Task Form */}
          <form onSubmit={handleAddTask} className="mt-4 flex gap-2">
            <input
              type="text"
              placeholder="Assign target task objective..."
              value={newTaskInput}
              onChange={(e) => setNewTaskInput(e.target.value)}
              className="flex-1 bg-zinc-950 border border-zinc-900 hover:border-zinc-800 focus:border-zinc-700 transition-all rounded-xl px-3.5 py-2 text-xs text-zinc-200 placeholder-zinc-600 outline-none"
            />
            <button
              type="submit"
              className="px-3.5 py-2 bg-zinc-200 hover:bg-white text-zinc-950 font-medium text-xs rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-4.5 h-4.5" />
              <span>Add</span>
            </button>
          </form>
        </section>

      </main>

      {/* --- Footer Status Indicators --- */}
      <footer className="relative z-10 w-full max-w-xl flex items-center justify-between px-2 text-[10.5px] text-zinc-500 font-mono pt-4 border-t border-zinc-900/40">
        <div className="flex items-center gap-1.5">
          <Activity className="w-3.5 h-3.5 text-zinc-600" />
          <span>CYCLES RECORDED : {sessionLogs.filter(l => l.type === 'focus').length}</span>
        </div>
        <div className="flex items-center gap-1">
          <Trophy className="w-3.5 h-3.5 text-amber-500/70" />
          <span>TOTAL TIME : {totalFocusedMinutes} MIN</span>
        </div>
      </footer>

      {/* --- Settings Panel Modal --- */}
      <AnimatePresence>
        {isSettingsOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop overlay */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSettingsOpen(false)}
              className="absolute inset-0 bg-zinc-950/80 backdrop-blur-md"
            />

            {/* Inner modal card */}
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className="relative w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-3xl z-10 text-left"
            >
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                  <div className="p-1 px-1.5 bg-zinc-800 border border-zinc-700 rounded-md text-zinc-300">
                    <Settings className="w-4 h-4" />
                  </div>
                  <h3 className="font-display font-medium text-white text-base">
                    Timer Adjustments
                  </h3>
                </div>
                <button 
                  onClick={() => setIsSettingsOpen(false)}
                  className="p-1.5 text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 transition-all rounded-lg"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>

              {/* Sliders Area */}
              <div className="space-y-4">
                
                {/* Focus duration */}
                <div>
                  <div className="flex justify-between text-xs font-mono font-medium text-zinc-400 mb-1.5">
                    <span>WORK DURATION</span>
                    <span className="text-rose-400 font-bold">{settings.focusTime} mins</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="60"
                    value={settings.focusTime}
                    onChange={(e) => handleSettingTimeChange('focusTime', Number(e.target.value))}
                    className="w-full accent-rose-500 bg-zinc-950 cursor-pointer h-1.5 rounded-lg appearance-none"
                  />
                </div>

                {/* Short break duration */}
                <div>
                  <div className="flex justify-between text-xs font-mono font-medium text-zinc-400 mb-1.5">
                    <span>SHORT BREAK</span>
                    <span className="text-emerald-400 font-bold">{settings.shortBreakTime} mins</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="30"
                    value={settings.shortBreakTime}
                    onChange={(e) => handleSettingTimeChange('shortBreakTime', Number(e.target.value))}
                    className="w-full accent-emerald-500 bg-zinc-950 cursor-pointer h-1.5 rounded-lg appearance-none"
                  />
                </div>

                {/* Long break duration */}
                <div>
                  <div className="flex justify-between text-xs font-mono font-medium text-zinc-400 mb-1.5">
                    <span>LONG BREAK</span>
                    <span className="text-cyan-400 font-bold">{settings.longBreakTime} mins</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="60"
                    value={settings.longBreakTime}
                    onChange={(e) => handleSettingTimeChange('longBreakTime', Number(e.target.value))}
                    className="w-full accent-cyan-500 bg-zinc-950 cursor-pointer h-1.5 rounded-lg appearance-none"
                  />
                </div>

                {/* Auto triggers / checks */}
                <div className="pt-2.5 border-t border-zinc-850 space-y-3">
                  
                  {/* Auto Start Breaks */}
                  <label className="flex items-center justify-between cursor-pointer select-none">
                    <span className="text-xs font-medium text-zinc-300">Auto-start Breaks</span>
                    <input 
                      type="checkbox"
                      checked={settings.autoStartBreaks}
                      onChange={(e) => setSettings(prev => ({ ...prev, autoStartBreaks: e.target.checked }))}
                      className="w-4 h-4 accent-rose-500 cursor-pointer"
                    />
                  </label>

                  {/* Auto Start Focus Cycles */}
                  <label className="flex items-center justify-between cursor-pointer select-none">
                    <span className="text-xs font-medium text-zinc-300">Auto-start Focus Sessions</span>
                    <input 
                      type="checkbox"
                      checked={settings.autoStartPomodoros}
                      onChange={(e) => setSettings(prev => ({ ...prev, autoStartPomodoros: e.target.checked }))}
                      className="w-4 h-4 accent-rose-500 cursor-pointer"
                    />
                  </label>
                </div>

                <div className="text-[10px] text-zinc-500 leading-relaxed pt-2">
                  * Dynamic adjustments immediately apply to the inactive countdown modes. Settings automatically save locally.
                </div>

              </div>

              {/* Close Button */}
              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => setIsSettingsOpen(false)}
                  className="px-4.5 py-2 hover:bg-zinc-800 text-zinc-300 hover:text-white font-medium text-xs rounded-xl border border-zinc-800 transition-all cursor-pointer"
                >
                  Apply Configuration
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- Historic Session Log Modal --- */}
      <AnimatePresence>
        {isHistoryOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop overlay */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsHistoryOpen(false)}
              className="absolute inset-0 bg-zinc-950/80 backdrop-blur-md"
            />

            {/* Inner modal card */}
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className="relative w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-3xl z-10 text-left"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="p-1 px-1.5 bg-zinc-800 border border-zinc-700 rounded-md text-zinc-300">
                    <History className="w-4.5 h-4.5" />
                  </div>
                  <h3 className="font-display font-medium text-white text-base">
                    Session Records
                  </h3>
                </div>
                <button 
                  onClick={() => setIsHistoryOpen(false)}
                  className="p-1.5 text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 transition-all rounded-lg"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>

              {/* History Log List */}
              <div className="space-y-3 max-h-72 overflow-y-auto pr-1 my-4">
                {sessionLogs.map((log) => {
                  const isFocus = log.type === 'focus';
                  return (
                    <div 
                      key={log.id} 
                      className="p-3 bg-zinc-950/50 hover:bg-zinc-950/80 border border-zinc-900 hover:border-zinc-850 rounded-xl flex items-center justify-between font-sans transition-all"
                    >
                      <div className="min-w-0 pr-2">
                        <span className={`text-[10px] font-mono font-semibold uppercase px-1.5 py-0.5 rounded-sm ${
                          isFocus ? 'bg-rose-500/10 text-rose-300' : 'bg-emerald-500/10 text-emerald-300'
                        }`}>
                          {log.type === 'focus' ? 'Focus Session' : log.type === 'shortBreak' ? 'Short Break' : 'Long Break'}
                        </span>
                        <p className="text-xs font-semibold text-zinc-300 truncate mt-1">{log.task}</p>
                        <span className="text-[10px] text-zinc-500 block font-mono mt-0.5">{log.timestamp}</span>
                      </div>
                      <span className="text-xs font-bold text-zinc-400 font-mono whitespace-nowrap">
                        +{log.duration}m
                      </span>
                    </div>
                  );
                })}

                {sessionLogs.length === 0 && (
                  <div className="text-center py-12 text-zinc-500 text-xs text-zinc-400">
                    Historical workflow records are currently empty. Complete focus cycles to log stats!
                  </div>
                )}
              </div>

              {/* Reset History Logs */}
              <div className="flex justify-between items-center mt-6 pt-3 border-t border-zinc-850">
                <button
                  onClick={() => {
                    if (confirm('Clear entire workflow session logs?')) {
                      setSessionLogs([]);
                      localStorage.removeItem('pomo_logs');
                      playSoundEffect('beep');
                    }
                  }}
                  className="px-3.5 py-1.5 text-xs text-rose-500 hover:text-rose-400 hover:bg-rose-500/5 transition-all rounded-lg"
                >
                  Reset Records
                </button>
                <button
                  onClick={() => setIsHistoryOpen(false)}
                  className="px-4 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium rounded-xl transition-all cursor-pointer"
                >
                  Dismiss
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
