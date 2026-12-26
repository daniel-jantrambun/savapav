import { Alert } from "../../shared/ui";
import { PerformanceCard } from "../performance";
import { AddActivitiesCard } from "./overview/AddActivitiesCard";
import { FormCard } from "./overview/FormCard";
import { RecentActivitiesCard } from "./overview/RecentActivitiesCard";
import { useOverview } from "./overview/useOverview";
import { useShowHidden } from "./useShowHidden";

export function ActivitiesPage() {
  const [showHidden, setShowHidden] = useShowHidden();
  const { activities, hasMore, load, garmin, loadError, reload, loadMore } = useOverview(showHidden);

  return (
    <>
      {loadError && <Alert>{loadError}</Alert>}
      <FormCard load={load} />
      <PerformanceCard />
      <AddActivitiesCard garminConnected={garmin?.connected} onChange={reload} />
      <RecentActivitiesCard
        activities={activities}
        hasMore={hasMore}
        onLoadMore={loadMore}
        showHidden={showHidden}
        onShowHiddenChange={setShowHidden}
      />
    </>
  );
}
