import { expandDecimal } from "@/lib/decimal";

export type CompositionInput = {weightKg:string|null;fatKg:string|null};
export type CompositionParts = {
  weightKg:string;fatKg:string;remainingKg:string;fatShare:string;remainingShare:string;
};
/** Preserve input decimals; use integer arithmetic only for the derived difference. */
export function compositionParts({weightKg,fatKg}:CompositionInput): CompositionParts | null {
  if (weightKg === null || fatKg === null) return null;
  const weight = expandDecimal(weightKg), fat = expandDecimal(fatKg);
  if (weight === null || fat === null || !Number.isFinite(Number(weight)) || !Number.isFinite(Number(fat))) return null;
  const scale = Math.max(weight.split(".")[1]?.length ?? 0,fat.split(".")[1]?.length ?? 0);
  const scaled = (value:string) => {
    const [whole,fraction=""] = value.split(".");
    return BigInt(whole+fraction.padEnd(scale,"0"));
  };
  const total = scaled(weight), fatMass = scaled(fat);
  if (total <= 0n || fatMass < 0n || fatMass > total) return null;
  const difference = (total-fatMass).toString().padStart(scale+1,"0");
  const remainingKg = scale ? difference.slice(0,-scale)+"."+difference.slice(-scale) : difference;
  // Display calculated shares to two places; preserve the reported percentage separately.
  const fatHundredths = (fatMass*10000n+total/2n)/total;
  const percent = (hundredths:bigint) => `${hundredths/100n}.${String(hundredths%100n).padStart(2,"0")}`;
  return {weightKg,fatKg,remainingKg,fatShare:percent(fatHundredths),remainingShare:percent(10000n-fatHundredths)};
}
