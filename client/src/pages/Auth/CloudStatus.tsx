import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { request } from "../../services/api";

export function CloudStatus({ login = false }: { login?: boolean }) {
  const { data, isError, isFetching, refetch } = useQuery({
    queryKey: ["account-availability"],
    queryFn: () => request<{ accounts: boolean; codes: boolean }>("/ready"),
    retry: false,
    staleTime: 15000,
    gcTime: 30000,
  });
  if (!isError && (!data || (data.accounts && data.codes))) return null;
  const offline = isError || !data?.accounts;
  return (
    <div
      role="status"
      className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3 text-sm"
    >
      {offline
        ? "Accounts and cloud sync are temporarily unavailable. You can still explore FitTrack in demo mode."
        : "Email codes are temporarily unavailable. Existing members can sign in with a password."}
      <div className="flex gap-4 mt-2">
        {!login && (
          <Link className="ft-link" to="/login">
            Sign in or try the demo
          </Link>
        )}
        <button className="ft-link" type="button" disabled={isFetching} onClick={() => void refetch()}>
          {isFetching ? "Checking…" : "Check again"}
        </button>
      </div>
    </div>
  );
}
