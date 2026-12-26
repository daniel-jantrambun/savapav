import { useCallback, useEffect, useState } from "react";
import { Alert, Card, errorMessage, Spinner } from "../../shared/ui";
import { AccountRow } from "./admin/AccountRow";
import { NewAccountCard } from "./admin/NewAccountCard";
import { type Account, accountsApi } from "./api";

/** Administration des comptes de la famille (admins uniquement). */
export function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const reload = useCallback(() => {
    accountsApi
      .accounts()
      .then(setAccounts)
      .catch((e) => setLoadError(errorMessage(e)));
  }, []);

  useEffect(reload, [reload]);

  return (
    <>
      {loadError && <Alert>{loadError}</Alert>}
      <Card title={accounts ? `Comptes (${accounts.length})` : "Comptes"}>
        {accounts === null ? (
          <Spinner />
        ) : (
          <ul className="divide-y divide-border">
            {accounts.map((account) => (
              <AccountRow key={account.id} account={account} onChange={reload} />
            ))}
          </ul>
        )}
      </Card>
      <NewAccountCard onCreated={reload} />
    </>
  );
}
