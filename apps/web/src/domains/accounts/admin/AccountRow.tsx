import { useState } from "react";
import { toast } from "../../../shared/toast";
import { Button } from "../../../shared/ui";
import { useAction } from "../../../shared/useAction";
import { type Account, accountsApi } from "../api";
import { useUser } from "../auth";
import { AccountSummary } from "./AccountSummary";
import { DeleteAccount } from "./DeleteAccount";
import { ResetPassword } from "./ResetPassword";

export function AccountRow({ account, onChange }: { account: Account; onChange: () => void }) {
  const isMe = account.id === useUser().id;
  const [mode, setMode] = useState<"idle" | "password" | "delete">("idle");
  const [password, setPassword] = useState("");
  const { busy, run } = useAction();

  const apply = (action: () => Promise<void>, success: string) =>
    run(async () => {
      await action();
      toast.success(success);
      setMode("idle");
      setPassword("");
      onChange();
    });
  const resetPassword = () =>
    apply(
      () => accountsApi.resetPassword(account.id, password),
      `Mot de passe de ${account.display_name} modifié. Transmettez-le-lui ; ses sessions ont été fermées.`,
    );
  const remove = () =>
    apply(() => accountsApi.deleteAccount(account.id), `Compte de ${account.display_name} supprimé.`);

  const form = { name: account.display_name, busy, onCancel: () => setMode("idle") };
  return (
    <li className="space-y-3 py-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <AccountSummary account={account} isMe={isMe} />
        {mode === "idle" && (
          <div className="flex gap-2">
            {!isMe && (
              <>
                <Button variant="secondary" onClick={() => setMode("password")}>
                  Mot de passe
                </Button>
                <Button variant="danger" onClick={() => setMode("delete")}>
                  Supprimer
                </Button>
              </>
            )}
          </div>
        )}
      </div>
      {mode === "password" && (
        <ResetPassword {...form} password={password} onChange={setPassword} onSubmit={resetPassword} />
      )}
      {mode === "delete" && <DeleteAccount {...form} onConfirm={remove} />}
    </li>
  );
}
