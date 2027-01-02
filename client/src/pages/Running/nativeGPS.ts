// Each native host restricts this channel to the FitTrack production origin and main frame.
type Sample = GeolocationCoordinates & { timestamp: number };
type Batch = { id: string; points: Sample[]; error: number };
type Port = {
  postMessage: (command: string) => void | Promise<Batch | boolean>;
  onmessage?: ((event: MessageEvent<string>) => void) | null;
};
const device = window as Window & { FitTrackGPS?: Port; webkit?: { messageHandlers?: { FitTrackGPS?: Port } } };
const android = device.FitTrackGPS;
const port = android ?? device.webkit?.messageHandlers?.FitTrackGPS;
export const nativeGPS = !!port;

export function watchNative(
  record: boolean,
  onFix: (position: Pick<GeolocationPosition, "coords" | "timestamp">) => void,
  onError: (code: number) => void
) {
  const channel = port!;
  const id = crypto.randomUUID();
  let closed = false;
  let waiting = false;
  function receive(batch: Batch) {
    if (closed || batch.id !== id) return;
    waiting = false;
    if (batch.error) return onError(batch.error);
    for (const point of batch.points) {
      onFix({ timestamp: point.timestamp, coords: point });
    }
    if (batch.points.length === 256) pull();
  }
  function send(action: string) {
    const reply = channel.postMessage(action + ":" + id);
    if (reply)
      void reply
        .then((data) => {
          if (typeof data === "object") receive(data);
        })
        .catch(() => {
          if (!closed) onError(2);
        });
  }
  function pull() {
    if (closed || document.hidden || waiting) return;
    waiting = true;
    send("read");
  }
  if (android) android.onmessage = (e) => receive(JSON.parse(e.data));
  send(record ? "start" : "locate");
  const timer = window.setInterval(pull, 750);
  document.addEventListener("visibilitychange", pull);
  return () => {
    closed = true;
    clearInterval(timer);
    document.removeEventListener("visibilitychange", pull);
    if (android) android.onmessage = null;
    send("stop");
  };
}
