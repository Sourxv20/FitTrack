import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Rotate3D } from "lucide-react";
import { createStage } from "./motion/stage";
import { timing } from "./motion/pose";
import { hasMotion, motions, type MotionId } from "./motion/profiles";

interface Props {
  id: string;
  name: string;
}
export function ExerciseAnimation({ id, name }: Props) {
  if (!hasMotion(id))
    return (
      <div className="rounded-xl bg-slate-900 text-sm p-4 text-slate-200">
        No motion model is available for {name}. See the technique guide or video demo.
      </div>
    );
  return <Player key={id} id={id} name={name} />;
}
function Player({ id, name }: { id: MotionId; name: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ReturnType<typeof createStage> | null>(null);
  const position = useRef(0);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [speed, setSpeed] = useState(1);
  const [camera, setCamera] = useState(0);
  const [, , angle, setup, action] = motions[id];
  const { duration, label } = timing(id, time);
  const views = [angle, 0, 88];
  useEffect(() => {
    const el = canvas.current!;
    const view = createStage(el, id);
    stage.current = view;
    const refresh = () => view.draw(position.current);
    const observer = new ResizeObserver(refresh);
    observer.observe(el);
    refresh();
    return () => {
      observer.disconnect();
      view.dispose();
      stage.current = null;
    };
  }, [id]);
  useEffect(() => {
    if (!playing) return;
    let request = 0,
      last = 0,
      shown = 0;
    const animate = (now: number) => {
      request = requestAnimationFrame(animate);
      if (now - last < 32) return;
      const dt = last ? Math.min(now - last, 100) : 0;
      last = now;
      if (document.hidden) return;
      position.current = (position.current + (dt * speed) / (duration * 1000)) % 1;
      stage.current?.draw(position.current);
      if (now - shown > 75) {
        shown = now;
        setTime(position.current);
      }
    };
    request = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(request);
  }, [playing, duration, speed]);
  const seek = (value: number) => {
    position.current = value;
    setTime(value);
    stage.current?.draw(value);
  };
  const button =
    "inline-flex items-center justify-center min-h-9 min-w-9 px-2 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-teal-400";
  return (
    <section
      aria-label={name + " movement demonstration"}
      className="rounded-xl overflow-hidden bg-[#0a1425] text-white"
    >
      <div className="flex items-center justify-between px-4 pt-3 gap-2">
        <span className="text-xs font-bold text-teal-300">{label}</span>
        <button
          type="button"
          title="Change viewing angle"
          onClick={() => {
            const next = (camera + 1) % views.length;
            setCamera(next);
            stage.current?.rotate(views[next]);
            seek(position.current);
          }}
          className={button + " gap-1.5"}
        >
          <Rotate3D size={16} />
          {["3D view", "Side", "Front"][camera]}
        </button>
      </div>
      <canvas
        className="block w-full h-[clamp(220px,35vh,330px)]"
        ref={canvas}
        role="img"
        aria-label={name + ". " + setup + " " + action}
        style={{ background: "radial-gradient(ellipse at center, #213957, transparent 73%)" }}
      />
      <div className="flex items-center gap-2 px-3 py-2">
        <button
          type="button"
          aria-label={playing ? "Pause motion" : "Play motion"}
          className={button}
          onClick={() => setPlaying(!playing)}
        >
          {playing ? <Pause size={16} /> : <Play size={16} />}
        </button>
        <button type="button" aria-label="Restart motion" className={button} onClick={() => seek(0)}>
          <RotateCcw size={16} />
        </button>
        <input
          aria-label="Motion position"
          type="range"
          min={0}
          max={1000}
          value={Math.round(time * 1000)}
          onChange={(e) => {
            setPlaying(false);
            seek(Number(e.target.value) / 1000);
          }}
          className="flex-1 min-w-0 cursor-pointer accent-teal-400 h-8"
        />
        <button
          type="button"
          className={button}
          aria-label="Playback speed"
          onClick={() => setSpeed(speed === 1 ? 0.5 : 1)}
        >
          {speed}×
        </button>
      </div>
      <div className="space-y-1 px-4 pt-3 pb-4 border-t border-white/10 text-xs leading-relaxed">
        <p className="text-slate-300">{setup}</p>
        <p className="font-semibold text-slate-100">{action}</p>
      </div>
    </section>
  );
}
