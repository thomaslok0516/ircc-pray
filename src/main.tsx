import { StrictMode, useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Music2, Volume2, VolumeX } from 'lucide-react';
import './styles.css';
import { MapleRain } from './MapleRain';
import { PrayerCharacter } from './PrayerCharacter';

const phases = ['一拜 IRCC', '再拜 IRCC', '三拜 IRCC'];

function Maple({ className = '' }: { className?: string }) {
  return <svg className={className} viewBox="0 0 64 64" fill="currentColor" aria-hidden="true"><path d="m32 4 6 15 8-5-3 17 12-3-4 10 5 5-21 5 1 12h-5l1-12-21-5 5-5-4-10 12 3-3-17 8 5z"/></svg>;
}

function App() {
  const [status, setStatus] = useState<'idle' | 'praying' | 'done'>('idle');
  const [step, setStep] = useState(0);
  const [run, setRun] = useState(0);
  const [posesReady, setPosesReady] = useState(false);
  const [poseError, setPoseError] = useState(false);
  const [muted, setMuted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [musicError, setMusicError] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const running = useRef(false);
  const audioRequest = useRef(0);
  useEffect(() => {
    const player = audio.current;
    if (player) player.volume = .32;
    return () => {
      audioRequest.current += 1;
      player?.pause();
    };
  }, []);

  async function playMusic() {
    const player = audio.current;
    if (!player) return;
    const request = ++audioRequest.current;
    setMusicError(false);
    try { await player.play(); }
    catch {
      if (request === audioRequest.current) {
        setPlaying(false);
        setMusicError(true);
      }
    }
  }

  function toggleMusic() {
    if (!muted && playing) {
      audioRequest.current += 1;
      setMuted(true);
      audio.current?.pause();
    } else {
      setMuted(false);
      void playMusic();
    }
  }

  function start() {
    if (running.current || !posesReady) return;
    running.current = true;
    setStatus('praying');
    setStep(0);
    setRun(value => value + 1);
    if (!muted) void playMusic();
  }

  const complete = useCallback(() => {
    setStatus('done');
    running.current = false;
  }, []);

  return <>
    <audio ref={audio} src="/assets/o-canada.ogg" loop preload="metadata" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={() => { setPlaying(false); setMusicError(true); }}/>
<div className="flag-shrine"><div className="flag-frame"><div className="canada-flag" role="img" aria-label="加拿大国旗"><i/><span><Maple/></span><i/></div></div><span className="shrine-line"/></div>
    <header className="header">

      <button className={`music-button ${playing ? 'is-playing' : ''}`} onClick={toggleMusic} aria-label={playing ? '暂停加拿大国歌' : '播放加拿大国歌'} aria-pressed={playing} title={playing ? '暂停 O Canada' : '播放 O Canada'}>
        {muted || musicError ? <VolumeX size={17}/> : playing ? <Volume2 size={17}/> : <Music2 size={17}/>}<span>O Canada</span>
        <span className="equalizer" aria-hidden="true"><i/><i/><i/></span>
      </button>
    </header>
    <main>
      <section className="ritual" aria-label="点击人物，完成三拜">
        <h1>拜托了，<span>IRCC。</span></h1>
        <div className={`scene ${status === 'done' ? 'scene-complete' : ''}`}>
          <div className="scene-glow"/><div className="orbit orbit-one"/><div className="orbit orbit-two"/>

          <span className="little-spark spark-one" aria-hidden="true">✧</span><span className="little-spark spark-two" aria-hidden="true">✦</span>
          <div className="ground-shadow"/><div className="prayer-mat"/>
          <button className="character-button" onClick={start} aria-label={!posesReady ? '正在准备祈愿人物' : status === 'praying' ? '正在完成三拜' : status === 'done' ? '再拜一次' : '点击人物开始三拜'} aria-disabled={status === 'praying' || !posesReady}>
            <PrayerCharacter run={run} onReady={setPosesReady} onError={setPoseError} onStep={setStep} onComplete={complete}/>
          </button>
          <svg className="scene-plant" viewBox="0 0 130 200" fill="none" aria-hidden="true"><path d="M60 200Q75 130 30 75M64 168Q110 143 108 98M52 135Q10 121 10 95M45 115Q69 78 59 56"/><path d="M29 76Q-5 61 10 37Q40 39 29 76M108 99Q83 70 110 49Q135 77 108 99M10 96Q-7 74 4 64Q29 76 10 96M59 57Q36 33 49 12Q75 33 59 57"/></svg>
          <div className="scene-stamp" aria-hidden="true">诚心<br/>祈愿</div>
        </div>
        <div className={`ritual-status ${status}`}>
          <p aria-live="polite" aria-atomic="true">{poseError ? '人物加载失败，请刷新重试' : !posesReady ? '正在准备，稍候片刻' : status === 'idle' ? '点击人物，心中默念' : status === 'praying' ? phases[step] : '礼成，愿你所盼皆如愿。'}</p>
          <div className="progress" aria-hidden="true">{[0,1,2].map(i=><span key={i} className={status === 'done' || status === 'praying' && i <= step ? 'active' : ''}/>)}</div>
          <span className="after-note">{status === 'done' ? '再点一下，再接好运' : '\u00a0'}</span>
        </div>
      </section>
    </main>
    {status === 'done' && <MapleRain/>}
    {musicError && <div className="music-error" role="status">音乐暂未播放，点右上角重试。</div>}
  </>;
}

createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>);
