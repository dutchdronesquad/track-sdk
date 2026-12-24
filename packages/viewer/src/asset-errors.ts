import { createContext } from "react";
import type { Controller } from "./controller";
export const AssetErrorContext = createContext<Controller | undefined>(
  undefined
);
