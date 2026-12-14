"use client";

import { useState } from "react";
import { ColorPicker, TextInput, UnstyledButton } from "@mantine/core";
import { HEX_PATTERN, normalizeHex } from "./category-schema";

type CustomColorPickerProps = {
  value: string;
  onChange: (hex: string) => void;
  onBlur?: () => void;
  error?: string;
};

// EyeDropper is not in TS DOM lib yet (Chromium); read via a loose window cast.
type EyeDropperCtor = new () => { open: () => Promise<{ sRGBHex: string }> };
type EyeDropperWindow = Window & { EyeDropper?: EyeDropperCtor };

const EYEDROPPER_ICON_PATH =
  "M17.66 5.41l.92.92-2.69 2.69-.92-.92 2.69-2.69M18.08 3.58c-.39 0-.78.15-1.06.44l-1.06 1.06-2.83-2.83-1.41 1.41 1.06 1.06-7.06 7.06c-.59.59-.92 1.38-.92 2.22V19h4.71c.84 0 1.63-.33 2.22-.92l7.06-7.06 1.06 1.06 1.41-1.41-2.83-2.83 1.06-1.06c.58-.59.58-1.54 0-2.12l-.41-.42z";

// Custom color section from the category design: Mantine ColorPicker
// (saturation area + hue slider, no swatches) over a hex row (chip + #RRGGBB
// input + eyedropper when the browser supports EyeDropper). Typing a partial
// hex keeps local text; valid hex propagates normalized uppercase.
export default function CustomColorPicker({
  value,
  onChange,
  onBlur,
  error,
}: CustomColorPickerProps) {
  const [hexText, setHexText] = useState(value);
  const [prevValue, setPrevValue] = useState(value);
  const [eyeDropperSupported] = useState(
    () => typeof window !== "undefined" && "EyeDropper" in window,
  );
  if (value !== prevValue) {
    setPrevValue(value);
    setHexText(value);
  }

  const handleTextChange = (text: string) => {
    setHexText(text);
    const normalized = normalizeHex(text);
    if (HEX_PATTERN.test(normalized)) onChange(normalized);
  };

  const handleTextBlur = () => {
    setHexText(normalizeHex(hexText));
    onBlur?.();
  };

  const handleEyedropper = async () => {
    try {
      const Ctor = (window as EyeDropperWindow).EyeDropper;
      if (!Ctor) return;
      const result = await new Ctor().open();
      onChange(normalizeHex(result.sRGBHex));
    } catch {
      // User cancelled the eyedropper; keep current color.
    }
  };

  const pickerValue = HEX_PATTERN.test(value) ? value : "#1B2864";

  return (
    <>
      <ColorPicker
        value={pickerValue}
        onChange={(next) => onChange(normalizeHex(next))}
        format="hex"
        withPicker
        fullWidth
        saturationLabel="Saturation"
        hueLabel="Hue"
        styles={{
          saturation: { height: 160, borderRadius: 12, border: "1px solid #424242" },
          slider: { height: 20, borderRadius: 10, marginTop: 12 },
          thumb: { borderColor: "#ffffff" },
        }}
      />
      <TextInput
        aria-label="Hex color"
        value={hexText}
        error={error}
        onChange={(event) => handleTextChange(event.currentTarget.value)}
        onBlur={handleTextBlur}
        autoComplete="off"
        spellCheck={false}
        radius={12}
        leftSection={
          <span
            aria-hidden
            style={{
              width: 20,
              height: 20,
              borderRadius: 6,
              border: "1px solid #424242",
              background: HEX_PATTERN.test(normalizeHex(hexText)) ? normalizeHex(hexText) : value,
              display: "inline-block",
              flex: "none",
            }}
          />
        }
        rightSection={
          eyeDropperSupported ? (
            <UnstyledButton
              type="button"
              onClick={() => void handleEyedropper()}
              style={{ display: "flex", background: "none", border: 0, padding: 0 }}
              aria-label="Pick color from screen"
            >
              <svg
                viewBox="0 0 24 24"
                width={20}
                height={20}
                fill="none"
                style={{ display: "block", color: "#c9c9c9" }}
                aria-hidden
              >
                <path d={EYEDROPPER_ICON_PATH} fill="currentColor" />
              </svg>
            </UnstyledButton>
          ) : undefined
        }
        rightSectionWidth={eyeDropperSupported ? 36 : undefined}
        styles={{
          input: {
            background: "#000000",
            border: "1px solid #424242",
            borderRadius: 12,
            color: "#ffffff",
            fontSize: 16,
            lineHeight: 1.4,
            minHeight: 52,
            paddingInlineStart: 46,
          },
        }}
      />
    </>
  );
}
