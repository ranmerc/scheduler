import { forwardRef } from "react";
import { TextInput, type TextInputProps } from "@mantine/core";

type TimeFieldProps = Omit<TextInputProps, "ref">;

// Block start/end time field (HH:MM, 24h). Same outline as NameField.
const TimeField = forwardRef<HTMLInputElement, TimeFieldProps>(function TimeField(
  { placeholder = "00:00", ...props },
  ref,
) {
  return (
    <TextInput
      ref={ref}
      aria-label="Time"
      placeholder={placeholder}
      autoComplete="off"
      inputMode="numeric"
      radius={12}
      styles={{
        input: {
          background: "#000000",
          border: "1px solid #424242",
          borderRadius: 12,
          color: "#ffffff",
          caretColor: "#ffffff",
          fontSize: 16,
          lineHeight: 1.4,
          minHeight: 52,
          paddingInline: 14,
        },
      }}
      {...props}
    />
  );
});

export default TimeField;
