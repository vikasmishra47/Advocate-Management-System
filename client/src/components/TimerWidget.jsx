import { IconPlayerPause, IconPlayerPlay, IconPlayerStop } from '@tabler/icons-react';
import { useTimer } from '../context/TimerContext';
import { useApp } from '../context/AppContext';

export default function TimerWidget() {
  const timer = useTimer();
  const { addToast, bumpData } = useApp();

  if (!timer.entry) return null;

  const label = timer.entry.case?.caseNumber || 'Timer';

  async function onStop() {
    try {
      await timer.stop();
      addToast('Time entry saved', 'success');
      bumpData();
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  return (
    <div className="timer-pill" role="status" aria-live="polite">
      <span className="timer-dot" data-paused={timer.paused ? 'true' : 'false'} />
      <span className="timer-label">{label}</span>
      <span className="timer-clock">{timer.display}</span>
      {timer.paused ? (
        <button type="button" className="icon-btn" aria-label="Resume timer" onClick={timer.resume}>
          <IconPlayerPlay size={14} />
        </button>
      ) : (
        <button type="button" className="icon-btn" aria-label="Pause timer" onClick={timer.pause}>
          <IconPlayerPause size={14} />
        </button>
      )}
      <button type="button" className="icon-btn" aria-label="Stop timer" onClick={onStop}>
        <IconPlayerStop size={14} />
      </button>
    </div>
  );
}
