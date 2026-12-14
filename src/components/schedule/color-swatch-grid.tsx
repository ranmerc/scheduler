"use client";

import { SimpleGrid, UnstyledButton } from "@mantine/core";
import { PRESET_COLORS } from "./schedule-schema";
import { EVENT_COLORS } from "./time-block";

type ColorSwatchGridProps = {
  value: string;
  onChange: (hex: string) => void;
};

const CHECK_ICON_PATH = "M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z";

// Preset color grid (5 x 2) from the category create/edit design: selected
// swatch gets a white outline + tick. Selecting a preset sets the hex.
export default function ColorSwatchGrid({ value, onChange }: ColorSwatchGridProps) {
  return (
    <SimpleGrid cols={5} spacing={12}>
      {PRESET_COLORS.map((color) => {
        const hex = EVENT_COLORS[color].bg.toUpperCase();
        const selected = value.toUpperCase() === hex;
        return (
          <UnstyledButton
            key={color}
            type="button"
            aria-label={color}
            onClick={() => onChange(hex)}
            style={{
              aspectRatio: "1",
              borderRadius: 12,
              border: "1px solid #424242",
              background: hex,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              ...(selected ? { outline: "2px solid #ffffff", outlineOffset: 2 } : {}),
            }}
          >
            {selected ? (
              <svg
                viewBox="0 0 24 24"
                width={22}
                height={22}
                fill="none"
                style={{ display: "block" }}
                aria-hidden
              >
                <path d={CHECK_ICON_PATH} fill="#ffffff" />
              </svg>
            ) : null}
          </UnstyledButton>
        );
      })}
    </SimpleGrid>
  );
}
