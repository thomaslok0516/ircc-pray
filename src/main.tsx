import { StrictMode, useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Music2, Volume2, VolumeX } from 'lucide-react';
import './styles.css';
import { IrccCompass } from './IrccCompass';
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

  return <div className="relative grid min-h-[100svh] grid-rows-[auto_1fr] bg-[radial-gradient(ellipse_at_50%_48%,#f1f2e5,#f6f7f1_65%)] md:grid-rows-[80px_1fr] md:[@media(max-height:650px)]:grid-rows-[58px_1fr]">
    <audio ref={audio} src="assets/o-canada.ogg" loop preload="metadata" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={() => { setPlaying(false); setMusicError(true); }}/>
    <header className="flex items-start justify-between gap-3 pb-2 pl-[max(clamp(16px,5vw,28px),env(safe-area-inset-left))] pr-[max(clamp(16px,5vw,28px),env(safe-area-inset-right))] pt-[max(16px,env(safe-area-inset-top))] md:items-center md:justify-end md:px-[clamp(22px,4vw,64px)] md:py-0">
      <div className="z-[2] flex aspect-[2/1] w-[clamp(132px,48vw,280px)] shrink-0 bg-white md:absolute md:left-[clamp(12px,2vw,28px)] md:top-[clamp(16px,3svh,28px)] md:w-1/2" role="img" aria-label="加拿大国旗">
        <i className="w-1/4 bg-canada"/>
        <span className="grid w-1/2 place-items-center text-canada"><Maple className="h-[77%] w-[77%]"/></span>
        <i className="w-1/4 bg-canada"/>
      </div>
      <button className="flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-[#dce2d5] bg-[#fafbf5]/50 px-3 text-xs text-[#647653] hover:border-[#b3bea8] hover:bg-[#fffdf6] md:min-h-10 md:px-3.5 md:text-[13px]" onClick={toggleMusic} aria-label={playing ? '暂停加拿大国歌' : '播放加拿大国歌'} aria-pressed={playing} title={playing ? '暂停 O Canada' : '播放 O Canada'}>
        {muted || musicError ? <VolumeX size={17}/> : playing ? <Volume2 size={17}/> : <Music2 size={17}/>}
        <span>O Canada</span>
        <span className="ml-0.5 hidden h-[13px] items-center gap-0.5 md:flex" aria-hidden="true">
          {[0, 1, 2].map(i => <i key={i} className={`h-[3px] w-0.5 rounded bg-[#96a184] ${playing ? 'motion-safe:animate-equalize' : ''}`} style={{ animationDelay: `${i * -.3}s` }}/>)}
        </span>
      </button>
    </header>
    <main className="grid min-w-0 place-items-center px-[clamp(12px,4vw,24px)] pb-[max(20px,env(safe-area-inset-bottom))] pt-2 md:px-0 md:pb-[15px] md:pt-[5px] md:[@media(max-height:650px)]:py-0">
      <section className="w-full text-center" aria-label="点击人物，完成三拜">
        <h1 className="mb-2 font-serif text-[clamp(28px,8vw,38px)] font-medium leading-[1.4] tracking-wide md:ml-[50%] md:w-1/2 md:text-[clamp(30px,3.2vw,42px)] md:tracking-[2px] md:[@media(max-height:650px)]:mb-0 md:[@media(max-height:650px)]:text-[25px]">
          拜托了，<span className="font-[Georgia,serif] tracking-normal text-ritual">IRCC。</span>
        </h1>
        <IrccCompass/>
        <div className="relative isolate mx-auto h-[clamp(230px,calc(100svh_-_300px),440px)] w-full max-w-[480px] md:h-[clamp(320px,62svh,650px)] md:max-w-none md:[@media(max-height:650px)]:h-[clamp(245px,55svh,350px)]">
          <div className="pointer-events-none absolute inset-[5%_2%] -z-10 rounded-[50%] bg-[radial-gradient(ellipse,#e6ead5b3_10%,#eaeddc70_49%,transparent_71%)] md:inset-[2%_5%_2%_52%]"/>
          <div className="pointer-events-none absolute bottom-[2%] left-1/2 h-[4%] w-[53%] -translate-x-1/2 rounded-[50%] bg-[#73835a]/15 blur-[7px] md:left-[63%] md:w-[23%] md:translate-x-0"/>
          <div className="pointer-events-none absolute bottom-[1%] left-1/2 h-[6%] w-[56%] -translate-x-1/2 rounded-[50%] border-[3px] border-double border-[#b7c0a2] bg-[#d3d9bf] opacity-70 md:left-[62%] md:w-1/4 md:translate-x-0"/>
          <button className="group absolute bottom-[2%] left-1/2 z-[4] aspect-[2/3] h-[min(96%,132vw)] max-w-[96%] -translate-x-1/2 touch-manipulation rounded-[45%_45%_20%_20%] aria-disabled:cursor-default md:left-[73%] md:h-[96%] md:max-w-none md:[@media(max-height:650px)]:h-[94%]" onClick={start} aria-label={!posesReady ? '正在准备祈愿人物' : status === 'praying' ? '正在完成三拜' : status === 'done' ? '再拜一次' : '点击人物开始三拜'} aria-disabled={status === 'praying' || !posesReady}>
            <PrayerCharacter run={run} onReady={setPosesReady} onError={setPoseError} onStep={setStep} onComplete={complete}/>
          </button>
        </div>
        <div className="min-h-[82px] pt-2 md:ml-[50%] md:min-h-[92px] md:w-1/2 md:[@media(max-height:650px)]:min-h-[74px] md:[@media(max-height:650px)]:pt-0">
          <p className={`font-serif text-base leading-relaxed tracking-[2px] md:text-[17px] md:tracking-[3px] ${status === 'praying' ? 'text-ritual' : 'text-[#647653]'}`} aria-live="polite" aria-atomic="true">{poseError ? '人物加载失败，请刷新重试' : !posesReady ? '正在准备，稍候片刻' : status === 'idle' ? '点击人物，心中默念' : status === 'praying' ? phases[step] : '礼成，愿你所盼皆如愿。'}</p>
          <div className="mt-3 flex justify-center gap-[9px]" aria-hidden="true">
            {[0, 1, 2].map(i => <span key={i} className={`size-[5px] rounded-full motion-safe:transition ${status === 'done' || (status === 'praying' && i <= step) ? 'scale-110 bg-[#a65f49]' : 'bg-[#d5dccb]'}`}/>)}
          </div>
          {status === 'done' && <span className="mt-2.5 block text-xs tracking-wide text-[#738066]">再点一下，再接好运</span>}
        </div>
      </section>
    </main>
    {status === 'done' && <MapleRain/>}
    {musicError && <div className="fixed right-4 top-[calc(max(16px,env(safe-area-inset-top))+52px)] z-10 rounded-lg border border-[#e1e3d7] bg-[#fffef5] px-3.5 py-2.5 text-xs text-[#756950] shadow-sm md:right-6 md:top-[75px]" role="status">音乐暂未播放，点右上角重试。</div>}
  </div>;
}

createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>);
