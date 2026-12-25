// Sports planifiables, communs à plusieurs domaines.

export type Sport = "run" | "bike" | "swim" | "gym";

export type Axis = "maintien" | "endurance" | "vitesse" | "technique" | "force";

export const SPORTS: Record<Sport, { label: string; icon: string; axes: Axis[] }> = {
  run: { label: "Course", icon: "🏃", axes: ["maintien", "endurance", "vitesse"] },
  bike: { label: "Vélo", icon: "🚴", axes: ["maintien", "endurance", "vitesse"] },
  swim: { label: "Natation", icon: "🏊", axes: ["maintien", "endurance", "vitesse", "technique"] },
  gym: { label: "Salle", icon: "🏋️", axes: ["maintien", "force"] },
};
export const SPORT_ORDER: Sport[] = ["run", "bike", "swim", "gym"];
