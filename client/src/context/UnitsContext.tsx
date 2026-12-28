import React, { createContext, useContext, useState } from "react";
import { loadUserGoals, saveUserGoals, UserGoals } from "../services/localStore";

export type Units = "metric" | "imperial";

interface UnitsContextType {
  units: Units;
  setUnits: (u: Units) => void;
  weightUnit: "kg" | "lb";
  distUnit: "km" | "mi";
  goals: UserGoals;
  setGoals: (g: UserGoals) => void;
}

const UnitsContext = createContext<UnitsContextType | undefined>(undefined);

export const UnitsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [units, setUnitsState] = useState<Units>(() => {
    const saved = localStorage.getItem("fittrack_units");
    return saved === "imperial" ? "imperial" : "metric";
  });

  const [goals, setGoalsState] = useState<UserGoals>(() => loadUserGoals());

  const setUnits = React.useCallback((u: Units) => {
    setUnitsState(u);
    localStorage.setItem("fittrack_units", u);
  }, []);

  const setGoals = (g: UserGoals) => {
    setGoalsState(g);
    saveUserGoals(g);
  };

  return (
    <UnitsContext.Provider
      value={{
        units,
        setUnits,
        weightUnit: units === "imperial" ? "lb" : "kg",
        distUnit: units === "imperial" ? "mi" : "km",
        goals,
        setGoals,
      }}
    >
      {children}
    </UnitsContext.Provider>
  );
};

export const useUnits = () => {
  const ctx = useContext(UnitsContext);
  if (!ctx) throw new Error("useUnits must be used within UnitsProvider");
  return ctx;
};
