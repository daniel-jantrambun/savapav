import { useState } from "react";
import { Button, Card, Checkbox, Spinner, StableLabel } from "../../../shared/ui";
import { ActivityList } from "../ActivityList";
import type { Activity } from "../api";

const MORE_LABELS = ["Afficher plus d'activités", "Chargement…"];

type Props = {
  activities: Activity[] | null; // null pendant le chargement
  hasMore: boolean;
  onLoadMore: () => Promise<void>;
  showHidden: boolean;
  onShowHiddenChange: (show: boolean) => void;
};

export function RecentActivitiesCard({
  activities,
  hasMore,
  onLoadMore,
  showHidden,
  onShowHiddenChange,
}: Props) {
  const [loadingMore, setLoadingMore] = useState(false);

  async function loadMore() {
    setLoadingMore(true);
    await onLoadMore();
    setLoadingMore(false);
  }

  return (
    <Card title="Dernières activités">
      <div className="-mt-2 mb-2">
        <Checkbox label="Afficher les activités cachées" checked={showHidden} onChange={onShowHiddenChange} />
      </div>
      {activities === null ? (
        <Spinner />
      ) : activities.length === 0 ? (
        <p className="text-sm text-ink-2">Aucune activité pour l'instant.</p>
      ) : (
        <>
          <ActivityList activities={activities} />
          {hasMore && (
            <div className="mt-4 flex justify-center">
              <Button variant="secondary" onClick={loadMore} disabled={loadingMore}>
                <StableLabel labels={MORE_LABELS} shown={loadingMore ? 1 : 0} />
              </Button>
            </div>
          )}
        </>
      )}
    </Card>
  );
}
