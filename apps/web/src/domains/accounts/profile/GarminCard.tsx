import { Alert, Card, Spinner } from "../../../shared/ui";
import { GarminCode, GarminConnected, GarminCredentials } from "./GarminSteps";
import { useGarminAccount } from "./useGarminAccount";

export function GarminCard() {
  const garmin = useGarminAccount();
  const { status, step, bind, busy } = garmin;

  if (garmin.loadError) return <Alert>{garmin.loadError}</Alert>;
  return (
    <Card title="Garmin Connect">
      {status === null ? (
        <Spinner />
      ) : status.connected ? (
        <GarminConnected status={status} busy={busy} onDisconnect={garmin.disconnect} />
      ) : step === "mfa" ? (
        <GarminCode bind={bind} busy={busy} onSubmit={garmin.submitCode} onCancel={garmin.cancelCode} />
      ) : (
        <GarminCredentials bind={bind} busy={busy} onSubmit={garmin.connect} />
      )}
    </Card>
  );
}
