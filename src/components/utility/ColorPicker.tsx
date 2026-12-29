import { IconCheck } from "@tabler/icons-react";
import { ColorMap, type ColorType } from "./Constants";
export function ColorPicker({
  current,
  onChange,
}: {
  current: ColorType | "";
  onChange: (value: ColorType | "") => void;
}) {
  return (
    <div className="colors" role="group" aria-label="Colors">
      {(Object.keys(ColorMap) as ColorType[]).map((color, i) => (
        <button
          type="button"
          key={color}
          aria-label={color}
          aria-pressed={color === current}
          style={{ animationDelay: i * 10 + "ms" }}
          onClick={() => onChange(current === color ? "" : color)}
        >
          <span className="swatch" style={{ background: ColorMap[color] }}>
            {color === current && <IconCheck size={18} stroke={3} />}
          </span>
        </button>
      ))}
    </div>
  );
}
