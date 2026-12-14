import { Text } from "@mantine/core";

type FieldLabelProps = {
  text: string;
};

// Small muted label above a block-creation field (15px, gutter-label size).
export default function FieldLabel({ text }: FieldLabelProps) {
  return (
    <Text fz={15} lh={1.3} c="#c9c9c9" style={{ margin: 0 }}>
      {text}
    </Text>
  );
}
