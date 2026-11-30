import { useContext } from "react";
import { FarmWorkflowContext } from "./FarmContextDefinition";

export function useFarmWorkflow() {
  const context = useContext(FarmWorkflowContext);
  if (!context) {
    throw new Error("useFarmWorkflow must be used within a FarmWorkflowProvider");
  }
  return context;
}
