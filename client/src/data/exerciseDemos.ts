import type { Exercise } from "../types";
import videos from "./exerciseVideos.json" with { type: "json" };

type Video = { id: string; channel?: string };
const library: Readonly<Record<string, Video>> = videos;

// The same movement can come from the catalog, a saved plan or an older API response.
export function getExerciseDemo(exercise: Pick<Exercise, "id" | "videoUrl">): Video | undefined {
  if (Object.hasOwn(library, exercise.id)) return library[exercise.id];
  if (!exercise.videoUrl) return;
  try {
    const url = new URL(exercise.videoUrl);
    if (url.protocol !== "https:") return;
    const host = url.hostname.replace(/^(www|m)\./, "");
    let id: string | null | undefined;
    if (host === "youtu.be") id = url.pathname.slice(1);
    else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      id =
        url.pathname === "/watch"
          ? url.searchParams.get("v")
          : url.pathname.match(/^\/(?:embed|shorts)\/([\w-]{11})\/?$/)?.[1];
    }
    if (id && /^[\w-]{11}$/.test(id)) return { id };
  } catch {
    // A custom exercise can have a missing or malformed link.
  }
}

export function withExerciseDemo(exercise: Exercise): Exercise {
  const demo = getExerciseDemo(exercise);
  return demo ? { ...exercise, videoUrl: "https://www.youtube.com/embed/" + demo.id } : exercise;
}
