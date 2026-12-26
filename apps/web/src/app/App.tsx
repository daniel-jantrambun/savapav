import { Navigate, Route, Routes } from "react-router";
import { AccountsPage, LoginPage, ProfilePage, SetupPage, useAuth } from "../domains/accounts";
import { ActivitiesPage, ActivityDetailPage, GraphsPage } from "../domains/activities";
import { NewBlockPage, NewPlanPage, PlanPage } from "../domains/plan";
import { Spinner } from "../shared/ui";
import { Header, navItems, TabBar } from "./Navigation";

export function App() {
  const { user, loading, needsSetup } = useAuth();

  if (loading) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <Spinner />
      </div>
    );
  }
  if (!user) return needsSetup ? <SetupPage /> : <LoginPage />;

  const nav = navItems(user.is_admin);

  return (
    <div className="min-h-dvh pb-20 sm:pb-0">
      <Header items={nav} name={user.display_name} />
      <main className="mx-auto max-w-3xl space-y-4 px-4 py-4 sm:py-6">
        <Routes>
          <Route path="/" element={<PlanPage />} />
          <Route path="/plans/nouveau" element={<NewBlockPage />} />
          <Route path="/plans/course" element={<NewPlanPage />} />
          <Route path="/plans/:planId" element={<PlanPage />} />
          <Route path="/activites" element={<ActivitiesPage />} />
          <Route path="/activites/:activityId" element={<ActivityDetailPage />} />
          <Route path="/graphes" element={<GraphsPage />} />
          <Route path="/profil" element={<ProfilePage />} />
          {user.is_admin && <Route path="/comptes" element={<AccountsPage />} />}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <TabBar items={nav} />
    </div>
  );
}
