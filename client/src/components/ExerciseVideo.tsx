import { ExternalLink, Search } from "lucide-react";
import type { Exercise } from "../types";
import { getExerciseDemo } from "../data/exerciseDemos";

export function ExerciseVideo({ exercise }: { exercise: Exercise }) {
  const demo = getExerciseDemo(exercise);
  if (!demo) {
    return (
      <a
        className="flex gap-2 items-center justify-center p-6 bg-slate-900 text-slate-100 text-sm font-bold rounded-xl"
        href={
          "https://www.youtube.com/results?search_query=" +
          encodeURIComponent(exercise.name + " " + exercise.equipment + " exercise demonstration")
        }
        target="_blank"
        rel="noopener noreferrer"
      >
        <Search size={16} /> Find a technique video on YouTube
      </a>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl bg-slate-950 text-white border border-slate-800">
      <iframe
        key={demo.id}
        className="w-full aspect-video min-h-[200px] block border-0 bg-black"
        src={"https://www.youtube.com/embed/" + demo.id + "?playsinline=1&rel=0"}
        title={exercise.name + " video demonstration"}
        referrerPolicy="strict-origin-when-cross-origin"
        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
      />
      <div className="flex items-center justify-between flex-wrap gap-x-3 gap-y-1 px-3 py-2 text-xs">
        <span className="text-slate-300 font-medium break-words">{demo.channel || exercise.name}</span>
        <a
          className="inline-flex items-center gap-1.5 py-1.5 font-bold text-white hover:underline underline-offset-4"
          href={"https://www.youtube.com/watch?v=" + demo.id}
          target="_blank"
          rel="noopener noreferrer"
        >
          Watch on YouTube <ExternalLink size={13} aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
