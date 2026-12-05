import { useEffect, useRef, useState } from 'react';
import { Compass, Navigation } from 'lucide-react';

const target = { latitude: 45.41801, longitude: -75.70093 };
const radians = Math.PI / 180;
const normalize = (degrees: number) => ((degrees % 360) + 360) % 360;

function bearingToIrcc({ latitude, longitude, accuracy }: GeolocationCoordinates) {
  const from = latitude * radians;
  const to = target.latitude * radians;
  const delta = (target.longitude - longitude) * radians;
  const x = Math.cos(from) * Math.sin(to) - Math.sin(from) * Math.cos(to) * Math.cos(delta);
  const y = Math.sin(delta) * Math.cos(to);
  const dot = Math.sin(from) * Math.sin(to) + Math.cos(from) * Math.cos(to) * Math.cos(delta);
  const distance = 6371000 * Math.atan2(Math.hypot(x, y), dot);
  if (distance <= Math.max(accuracy, 25)) return null;

  // Use the straight line on a north-up Web Mercator map, taking the nearer
  // copy of the destination across the date line.
  const projectedLatitude = (degrees: number) => {
    const clamped = Math.max(-85.05112878, Math.min(85.05112878, degrees));
    return Math.asinh(Math.tan(clamped * radians));
  };
  const east = (normalize(target.longitude - longitude + 180) - 180) * radians;
  const north = projectedLatitude(target.latitude) - projectedLatitude(latitude);
  return normalize(Math.atan2(east, north) / radians);
}

type CompassEvent = DeviceOrientationEvent & {
  webkitCompassHeading?: number;
  webkitCompassAccuracy?: number;
};
type OrientationApi = typeof DeviceOrientationEvent & {
  requestPermission?: (absolute?: boolean) => Promise<'granted' | 'denied'>;
};

function readHeading(event: CompassEvent) {
  if (event.webkitCompassHeading !== undefined) {
    return Number.isFinite(event.webkitCompassHeading) && event.webkitCompassHeading >= 0
      && (event.webkitCompassAccuracy ?? 0) >= 0 ? event.webkitCompassHeading : null;
  }
  if ((!event.absolute && event.type !== 'deviceorientationabsolute') || event.alpha === null) return null;
  const tilt = (event.beta ?? 0) * radians;
  const roll = (event.gamma ?? 0) * radians;
  // Use the screen's top edge normally, blending toward the rear camera direction
  // when it is held upright and that edge has little horizontal projection.
  const topProjection = Math.cos(tilt);
  const uprightWeight = Math.max(0, 1 - Math.abs(topProjection) / .4);
  const rearSign = Math.sign(tilt) || 1;
  const east = -Math.sin(roll) * uprightWeight * rearSign;
  const north = Math.abs(topProjection) * (1 - uprightWeight)
    + Math.sin(tilt) * Math.cos(roll) * uprightWeight * rearSign;
  if (Math.hypot(east, north) < .01) return null;
  return normalize(Math.atan2(east, north) / radians - event.alpha);
}

export function IrccCompass() {
  const [bearing, setBearing] = useState<number | null>(null);
  const [rotation, setRotation] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [active, setActive] = useState(false);
  const stop = useRef<(() => void) | null>(null);

  useEffect(() => () => stop.current?.(), []);

  async function start() {
    if (stop.current) return;
    if (!window.isSecureContext || !navigator.geolocation || !window.DeviceOrientationEvent) {
      setMessage('请用支持指南针的手机打开 HTTPS 页面。');
      return;
    }

    let cancelled = false;
    let timeout: number | undefined;
    let destination: number | null = null;
    let heading: number | null = null;
    let lastRotation: number | null = null;

    function update() {
      if (destination === null || heading === null) return;
      window.clearTimeout(timeout);
      const angle = window.screen.orientation?.angle ?? 0;
      const next = normalize(destination - heading + angle);
      lastRotation = lastRotation === null
        ? next
        : lastRotation + normalize(next - lastRotation + 180) - 180;
      setRotation(lastRotation);
      setMessage('');
    }

    function onOrientation(event: CompassEvent) {
      const value = readHeading(event);
      if (value === null) return;
      heading = value;
      update();
    }

    const cleanup = () => {
      cancelled = true;
      window.clearTimeout(timeout);
      window.removeEventListener('deviceorientation', onOrientation);
      window.removeEventListener('deviceorientationabsolute', onOrientation);
      window.removeEventListener('orientationchange', update);
      stop.current = null;
    };
    stop.current = cleanup;

    function fail(reason: string) {
      cleanup();
      setActive(false);
      setMessage(reason);
    }

    setActive(true);
    setBearing(null);
    setRotation(null);
    setMessage('等待朝向和定位权限…');

    try {
      const api = window.DeviceOrientationEvent as OrientationApi;
      if (api.requestPermission && await api.requestPermission(true) !== 'granted') {
        if (!cancelled) fail('未获得朝向权限。');
        return;
      }
      if (cancelled) return;
      window.addEventListener('deviceorientation', onOrientation);
      window.addEventListener('deviceorientationabsolute', onOrientation);
      window.addEventListener('orientationchange', update);
      navigator.geolocation.getCurrentPosition(({ coords }) => {
        if (cancelled) return;
        destination = bearingToIrcc(coords);
        if (destination === null) {
          fail('你已在 IRCC 附近。');
          return;
        }
        setBearing(destination);
        if (heading === null) {
          setMessage('正在读取手机朝向…');
          timeout = window.setTimeout(() => fail('没有收到指南针数据，请检查朝向权限后重试。'), 8000);
        }
        update();
      }, () => {
        if (!cancelled) fail('未能获取位置，请检查定位权限后重试。');
      }, { timeout: 10000, maximumAge: 60000 });
    } catch {
      if (!cancelled) fail('暂时无法读取手机朝向，请重试。');
    }
  }

  return <div className="mx-auto mt-2 grid w-full max-w-sm grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 md:hidden [@media(pointer:fine)]:hidden">
    <span className="text-right text-xs leading-relaxed text-[#4e6046]">
      {rotation !== null ? '渥太华 · IRCC' : active ? '点按关闭' : '点按开启指南针'}
    </span>
    <button
      type="button"
      aria-label={active ? '关闭 IRCC 指南针' : '开启 IRCC 指南针'}
      aria-pressed={active}
      className="group rounded-full p-1"
      onClick={() => {
        if (stop.current) {
          stop.current();
          setActive(false);
          setBearing(null);
          setRotation(null);
          setMessage('');
        } else void start();
      }}
    >
      <span className="relative grid size-[72px] place-items-center rounded-full border border-[#b7c0a2] bg-white/60 shadow-sm group-hover:border-[#788a69]" aria-hidden="true">
        <i className="absolute top-1.5 h-2 w-0.5 rounded bg-ink"/>
        <i className="absolute bottom-2 size-1 rounded-full bg-[#b7c0a2]"/>
        <i className="absolute left-2 size-1 rounded-full bg-[#b7c0a2]"/>
        <i className="absolute right-2 size-1 rounded-full bg-[#b7c0a2]"/>
        {rotation === null ? <Compass size={28} className="text-[#53694c]"/> : <Navigation
          size={32}
          fill="currentColor"
          className="text-ritual motion-safe:transition-transform motion-safe:duration-150"
          style={{ transform: `rotate(${rotation - 45}deg)` }}
        />}
      </span>
    </button>
    <div role="status" className="text-left text-xs leading-relaxed text-[#4e6046]">
      {message && <p>{message}</p>}
      {bearing !== null && rotation === null && <p>地图方位约 {Math.round(bearing) % 360}°</p>}
      {!message && bearing === null && !active && <p>需定位和朝向权限</p>}
    </div>
  </div>;
}
