import { useId, type ComponentProps } from "react";
import { fieldClass } from "./Input";

type SelectProps = ComponentProps<"select"> & {
  label: string;
  options: readonly string[];
};

export function Select({
  label,
  options,
  id,
  className = "",
  ...props
}: SelectProps) {
  const autoId = useId();
  const selectId = id ?? autoId;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={selectId} className="text-ink text-sm">
        {label}
      </label>
      <select id={selectId} className={fieldClass} {...props}>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </div>
  );
}
