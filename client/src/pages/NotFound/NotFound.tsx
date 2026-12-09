import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Compass } from "lucide-react";

export const NotFound: React.FC = () => {
  return (
    <main className="min-h-screen bg-[#0A0E17] text-[#E8ECF4] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-[#0F1522] border border-white/10 rounded-xl p-8 space-y-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#9AA4B8]">
            Error 404
          </span>
          <Compass size={20} strokeWidth={1.5} className="text-[#FF7A45]" />
        </div>
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Page not found</h1>
          <p className="text-sm text-[#9AA4B8] leading-relaxed">
            The route you requested does not exist or has moved. Return to your dashboard to continue training.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C6FF3D] text-[#0A0E17] text-sm font-semibold"
          >
            <ArrowLeft size={16} strokeWidth={1.5} />
            Back to Dashboard
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#151C2C] border border-white/10 text-[#E8ECF4] text-sm font-medium"
          >
            Home
          </Link>
        </div>
      </div>
    </main>
  );
};
