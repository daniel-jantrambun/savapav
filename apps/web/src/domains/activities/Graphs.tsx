import { Link } from "react-router";
import { Alert, Card, Spinner } from "../../shared/ui";
import { ActivityList } from "./ActivityList";
import { CategoryCard } from "./graphs/CategoryCard";
import { Filters } from "./graphs/Filters";
import { useGraphs } from "./graphs/useGraphs";
import { useShowHidden } from "./useShowHidden";

function EmptyCard() {
  return (
    <Card>
      <p className="text-sm text-ink-2">
        Aucune activité sur cette période.{" "}
        <Link to="/activites" className="text-accent underline">
          Importez vos activités
        </Link>{" "}
        pour voir vos graphes.
      </p>
    </Card>
  );
}

export function GraphsPage() {
  const [showHidden, setShowHidden] = useShowHidden();
  const { stats, list, error, available, cat, weeks, select } = useGraphs(showHidden);

  if (error) return <Alert>{error}</Alert>;
  if (!stats) return <Spinner />;

  const data = cat && stats.categories[cat];

  return (
    <>
      <Filters
        available={available}
        cat={cat}
        weeks={weeks}
        monthly={data?.bucket === "month"}
        onSelect={select}
        showHidden={showHidden}
        onShowHiddenChange={setShowHidden}
      />
      {data ? (
        <>
          <CategoryCard cat={cat} data={data} weeks={weeks} />
          <Card title="Activités">{list === null ? <Spinner /> : <ActivityList activities={list} />}</Card>
        </>
      ) : (
        <EmptyCard />
      )}
    </>
  );
}
