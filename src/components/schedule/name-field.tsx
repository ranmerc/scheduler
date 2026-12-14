import { forwardRef } from "react";
import { TextInput, type TextInputProps } from "@mantine/core";

type NameFieldProps = Omit<TextInputProps, "ref"> & {
  placeholder: string;
};

// Schedule-name text field on the landing screen. Same outline as EmptyBlock
// (1px #424242, 12px radius, black fill), JetBrains Mono 16px.
// Forwards ref + handlers so it works with react-hook-form `register`.
const NameField = forwardRef<HTMLInputElement, NameFieldProps>(function NameField(
  { placeholder, ...props },
  ref,
) {
  return (
    <TextInput
      ref={ref}
      aria-label="Schedule name"
      placeholder={placeholder}
      autoComplete="off"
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

export default NameField;
