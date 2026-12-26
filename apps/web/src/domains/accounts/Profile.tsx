import { Button } from "../../shared/ui";
import { useAuth } from "./auth";
import { ApiKeyCard } from "./profile/ApiKeyCard";
import { DataCard } from "./profile/DataCard";
import { GarminCard } from "./profile/GarminCard";
import { PasswordCard } from "./profile/PasswordCard";
import { ProfileCard } from "./profile/ProfileCard";

export function ProfilePage() {
  const { logout } = useAuth();
  return (
    <>
      <ProfileCard />
      <ApiKeyCard />
      <GarminCard />
      <DataCard />
      <PasswordCard />
      <Button variant="danger" className="w-full sm:w-auto" onClick={logout}>
        Se déconnecter
      </Button>
    </>
  );
}
