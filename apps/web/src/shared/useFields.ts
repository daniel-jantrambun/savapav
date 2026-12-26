import { type ChangeEvent, useState } from "react";

/** Valeurs des champs texte d'un formulaire. `bind("nom")` relie un `Field` à sa valeur. */
export function useFields<T extends Record<string, string>>(initial: T) {
  const [values, setValues] = useState(initial);
  const set = (changes: Partial<T>) => setValues((current) => ({ ...current, ...changes }));
  const bind = (name: keyof T) => ({
    value: values[name],
    onChange: (event: ChangeEvent<HTMLInputElement>) =>
      set({ [name]: event.target.value } as unknown as Partial<T>),
  });
  return { values, set, bind };
}

export type Bind<T extends Record<string, string>> = ReturnType<typeof useFields<T>>["bind"];
