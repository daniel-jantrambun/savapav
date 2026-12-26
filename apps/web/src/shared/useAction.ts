import { useState } from "react";
import { toast } from "./toast";
import { errorMessage } from "./ui";

/** Action de l'utilisateur : `busy` pendant qu'elle tourne, et son erreur éventuelle dans un toast. */
export function useAction() {
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    toast.clear();
    try {
      await action();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return { busy, run };
}
