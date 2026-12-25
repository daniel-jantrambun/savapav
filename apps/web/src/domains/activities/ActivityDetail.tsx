import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { Alert, errorMessage, Spinner } from "../../shared/ui";
import { type ActivityDetail, activitiesApi } from "./api";
import { Curves } from "./detail/Curves";
import { HrZones } from "./detail/HrZones";
import { PoolLengths } from "./detail/PoolLengths";
import { Splits } from "./detail/Splits";
import { Summary } from "./detail/Summary";
import { CATEGORIES } from "./format";

export function ActivityDetailPage() {
  const { activityId } = useParams();
  const [detail, setDetail] = useState<ActivityDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!activityId) return;
    activitiesApi
      .activity(activityId)
      .then(setDetail)
      .catch((e) => setError(errorMessage(e)));
  }, [activityId]);

  if (error) return <Alert>{error}</Alert>;
  if (!detail) return <Spinner />;

  const { category, streams, splits = [], pool_length_m: pool, lengths = [], hr_zones: zones } = detail;
  return (
    <>
      <Link to={`/graphes?type=${category}`} className="text-sm text-ink-2 underline">
        ← {CATEGORIES[category].label} : graphes et activités
      </Link>
      <Summary detail={detail} onHiddenChange={(hidden) => setDetail({ ...detail, hidden })} />
      {detail.unavailable && <Alert kind="info">Courbes indisponibles : {detail.unavailable}.</Alert>}
      {streams && <Curves detail={detail} streams={streams} />}
      {splits.length > 1 && <Splits splits={splits} category={category} />}
      {pool && lengths.length > 0 && <PoolLengths pool={pool} lengths={lengths} />}
      {zones && <HrZones zones={zones} />}
    </>
  );
}
