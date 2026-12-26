import type { Account } from "../api";

function garminState(account: Account): string {
  if (!account.garmin_connected) return "non connecté";
  if (account.garmin_error) return "⚠ dernière synchro en échec";
  if (!account.last_sync_at) return "connecté";
  return `synchro le ${new Date(account.last_sync_at).toLocaleDateString("fr-FR")}`;
}

export function AccountSummary({ account, isMe }: { account: Account; isMe: boolean }) {
  return (
    <div>
      <p className="font-medium">
        {account.display_name}
        {account.is_admin && (
          <span className="ml-2 rounded bg-surface-2 px-1.5 py-0.5 text-xs font-normal text-ink-2">
            Admin
          </span>
        )}
        {isMe && <span className="ml-2 text-xs font-normal text-ink-3">(vous)</span>}
      </p>
      <p className="text-xs text-ink-3">
        @{account.username} · {account.activities} activité{account.activities > 1 ? "s" : ""} ·{" "}
        {account.plans} plan{account.plans > 1 ? "s" : ""}
      </p>
      <p className="text-xs text-ink-3">Garmin : {garminState(account)}</p>
    </div>
  );
}
