import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { resolveWorkoutImage } from '../../assets';
import { formatTimer } from '../../lib/date';
import { playTimerChime } from '../../lib/notifications';
import type { Exercise } from '../../types';
import { Modal } from './Modal';
import { SafeImage } from './SafeImage';

interface ExerciseVideoModalProps {
  exercise: Exercise | null;
  onClose: () => void;
}

export function ExerciseVideoModal({ exercise, onClose }: ExerciseVideoModalProps) {
  const [viewMode, setViewMode] = useState<'motion' | 'photo'>('motion');
  const [isPlaying, setIsPlaying] = useState(true);
  const [restLeft, setRestLeft] = useState(60);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (exercise) {
      setRestLeft(exercise.restSeconds);
      setTimerRunning(false);
      setIsPlaying(true);
      setViewMode('motion');
    }
  }, [exercise]);

  useEffect(() => {
    if (!timerRunning) return;
    if (restLeft <= 0) {
      setTimerRunning(false);
      playTimerChime();
      return;
    }
    const id = setTimeout(() => setRestLeft((prev) => prev - 1), 1000);
    return () => clearTimeout(id);
  }, [timerRunning, restLeft]);

  if (!exercise) return null;

  const imgSrc = resolveWorkoutImage(exercise.imageKey);

  return (
    <Modal
      open={Boolean(exercise)}
      onClose={onClose}
      title={exercise.name}
      subtitle={`${exercise.muscleGroup} · ${exercise.equipment} · ${exercise.sets} sets × ${exercise.reps}`}
      maxWidthClass="max-w-2xl"
    >
      <div className="mb-4 flex items-center gap-1 rounded-xl bg-[#0B0D0F] p-1 w-fit border border-white/8">
        <button
          type="button"
          onClick={() => setViewMode('motion')}
          className={`rounded-lg px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
            viewMode === 'motion'
              ? 'bg-[#A3FF12] text-[#08090A]'
              : 'text-[#9DA3AE] hover:text-[#F4F5F6]'
          }`}
        >
          Animated Form Guide
        </button>
        <button
          type="button"
          onClick={() => setViewMode('photo')}
          className={`rounded-lg px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
            viewMode === 'photo'
              ? 'bg-[#A3FF12] text-[#08090A]'
              : 'text-[#9DA3AE] hover:text-[#F4F5F6]'
          }`}
        >
          Reference Photo
        </button>
      </div>

      <div className="relative mb-5 aspect-[16/9] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#0B0D0F]">
        {viewMode === 'motion' ? (
          <div className="relative flex h-full w-full flex-col items-center justify-center bg-[#0B0D0F]">
            <svg viewBox="0 0 420 210" className="h-full w-full" aria-label={`Animated demonstration for ${exercise.name}`}>
              <line x1="28" y1="184" x2="392" y2="184" stroke="rgba(255,255,255,0.12)" strokeWidth="2" />
              <g className={isPlaying ? (exercise.videoCueType === 'squat' ? 'anim-squat' : exercise.videoCueType === 'curl' ? 'anim-curl' : 'anim-press') : ''}>
                {exercise.videoCueType === 'press' && (
                  <>
                    <line x1="120" y1="88" x2="300" y2="88" stroke="#F4F5F6" strokeWidth="6" strokeLinecap="round" />
                    <rect x="116" y="66" width="14" height="44" rx="3" fill="#A3FF12" />
                    <rect x="290" y="66" width="14" height="44" rx="3" fill="#A3FF12" />
                    <line x1="175" y1="88" x2="185" y2="142" stroke="#9DA3AE" strokeWidth="5" strokeLinecap="round" />
                    <line x1="245" y1="88" x2="235" y2="142" stroke="#9DA3AE" strokeWidth="5" strokeLinecap="round" />
                  </>
                )}
                {exercise.videoCueType === 'pull' && (
                  <>
                    <line x1="120" y1="44" x2="300" y2="44" stroke="#A3FF12" strokeWidth="5" strokeLinecap="round" />
                    <circle cx="210" cy="84" r="16" fill="#F4F5F6" />
                    <line x1="210" y1="100" x2="210" y2="152" stroke="#F4F5F6" strokeWidth="8" strokeLinecap="round" />
                    <line x1="168" y1="44" x2="188" y2="108" stroke="#9DA3AE" strokeWidth="6" strokeLinecap="round" />
                    <line x1="252" y1="44" x2="232" y2="108" stroke="#9DA3AE" strokeWidth="6" strokeLinecap="round" />
                  </>
                )}
                {exercise.videoCueType === 'squat' && (
                  <>
                    <line x1="126" y1="68" x2="294" y2="68" stroke="#F4F5F6" strokeWidth="5" strokeLinecap="round" />
                    <rect x="122" y="48" width="12" height="40" rx="2" fill="#A3FF12" />
                    <rect x="286" y="48" width="12" height="40" rx="2" fill="#A3FF12" />
                    <circle cx="210" cy="54" r="14" fill="#F4F5F6" />
                    <line x1="210" y1="68" x2="210" y2="122" stroke="#F4F5F6" strokeWidth="8" strokeLinecap="round" />
                    <line x1="210" y1="122" x2="180" y2="162" stroke="#9DA3AE" strokeWidth="6" strokeLinecap="round" />
                    <line x1="210" y1="122" x2="240" y2="162" stroke="#9DA3AE" strokeWidth="6" strokeLinecap="round" />
                  </>
                )}
                {exercise.videoCueType === 'curl' && (
                  <>
                    <circle cx="210" cy="60" r="16" fill="#F4F5F6" />
                    <line x1="210" y1="78" x2="210" y2="160" stroke="#9DA3AE" strokeWidth="8" strokeLinecap="round" />
                    <line x1="210" y1="102" x2="262" y2="102" stroke="#F4F5F6" strokeWidth="6" strokeLinecap="round" />
                    <circle cx="268" cy="102" r="12" fill="#A3FF12" />
                  </>
                )}
                {exercise.videoCueType === 'plank' && (
                  <>
                    <circle cx="122" cy="126" r="13" fill="#F4F5F6" />
                    <line x1="136" y1="134" x2="296" y2="152" stroke="#A3FF12" strokeWidth="8" strokeLinecap="round" />
                    <line x1="146" y1="136" x2="146" y2="178" stroke="#F4F5F6" strokeWidth="5" strokeLinecap="round" />
                    <line x1="296" y1="152" x2="306" y2="178" stroke="#F4F5F6" strokeWidth="5" strokeLinecap="round" />
                  </>
                )}
              </g>
            </svg>
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-[#9DA3AE]">
              <span className="font-mono tabular-nums">Tempo {exercise.tempo} · Control each phase</span>
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#171A1E]/90 px-3 py-1.5 text-xs font-medium text-[#F4F5F6] hover:border-[#A3FF12]/50"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {isPlaying ? 'Pause' : 'Play'}
              </button>
            </div>
          </div>
        ) : (
          <SafeImage
            src={imgSrc}
            alt={exercise.name}
            label={exercise.muscleGroup}
            variant={exercise.imageKey === 'shoulder' || exercise.imageKey === 'arms' ? exercise.imageKey : 'default'}
            className="h-full w-full object-cover"
          />
        )}
      </div>

      <div className="grid gap-5 sm:grid-cols-[1.4fr_1fr]">
        <div>
          <h3 className="text-sm font-semibold text-[#F4F5F6]">Execution Cues</h3>
          <ol className="mt-2.5 space-y-2 text-sm text-[#C8CDD5]">
            {exercise.instructions.map((step, idx) => (
              <li key={idx} className="flex gap-2.5">
                <span className="font-mono text-xs text-[#A3FF12] tabular-nums pt-0.5">
                  0{idx + 1}.
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          <div className="mt-4 rounded-xl border border-white/8 bg-[#171A1E] p-3.5 text-xs leading-relaxed text-[#C8CDD5]">
            <span className="font-semibold text-[#A3FF12]">Form cue: </span>
            {exercise.formTip}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-white/8 bg-[#171A1E] p-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#9DA3AE]">
              <Timer className="h-4 w-4 text-[#A3FF12]" aria-hidden="true" />
              <span>Rest Timer</span>
            </div>
            <div className="mt-3 font-mono text-4xl font-semibold text-[#F4F5F6] tabular-nums">
              {formatTimer(restLeft)}
            </div>
            <p className="mt-1 text-xs text-[#9DA3AE]">
              Recommended rest: {exercise.restSeconds}s between sets
            </p>
          </div>
          <div className="mt-5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#A3FF12] px-4 py-2.5 text-xs font-semibold text-[#08090A] transition-colors hover:bg-[#B6FF42]"
            >
              {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {timerRunning ? 'Pause' : 'Start'}
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setRestLeft(exercise.restSeconds);
              }}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#111315] text-[#9DA3AE] hover:text-[#F4F5F6]"
              aria-label="Reset rest timer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
