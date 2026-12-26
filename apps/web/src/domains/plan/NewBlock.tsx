import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Alert, errorMessage, Spinner } from "../../shared/ui";
import { type Analysis, planApi } from "./api";
import { AnalysisCard } from "./new-block/AnalysisCard";
import { BlockForm } from "./new-block/BlockForm";

export function NewBlockPage() {
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    planApi
      .analysis()
      .then(setAnalysis)
      .catch((e) => setError(errorMessage(e)));
  }, []);

  if (error) return <Alert>{error}</Alert>;
  if (!analysis) return <Spinner label="Analyse de vos activités…" />;

  return (
    <>
      <AnalysisCard analysis={analysis} />
      <BlockForm analysis={analysis} />
      <p className="text-center text-sm">
        <Link to="/plans/course" className="text-ink-2 underline">
          Vous préparez une course à une date précise ? Plan course à pied
        </Link>
      </p>
    </>
  );
}
