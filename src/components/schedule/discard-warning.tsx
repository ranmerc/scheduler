import { Button, Group, Modal, Stack, Text } from "@mantine/core";

type DiscardWarningProps = {
  opened: boolean;
  kind?: "block" | "category";
  onKeepEditing: () => void;
  onDiscard: () => Promise<void> | void;
};

const COPY = {
  block: "This block hasn't been saved yet. If you go back now, these changes will be lost.",
  category: "This category hasn't been saved yet. If you go back now, these changes will be lost.",
} as const;

// Unsaved-changes warning (Doop frame dn2ZLzLvKq): dim overlay + dark card,
// red triangle heading, outlined Keep editing / red Discard.
export default function DiscardWarning({
  opened,
  kind = "block",
  onKeepEditing,
  onDiscard,
}: DiscardWarningProps) {
  return (
    <Modal
      opened={opened}
      onClose={onKeepEditing}
      withCloseButton={false}
      centered
      transitionProps={{ transition: "pop", duration: 180, timingFunction: "ease-out" }}
      overlayProps={{ color: "#000000", opacity: 0.72, blur: 0 }}
      styles={{
        body: { padding: 0 },
        content: {
          background: "#111111",
          border: "1px solid #424242",
          borderRadius: 16,
          maxWidth: 340,
        },
      }}
    >
      <Stack gap={12} p={24}>
        <Group gap={10} wrap="nowrap" align="center">
          <svg
            viewBox="0 0 24 24"
            width={20}
            height={20}
            fill="none"
            style={{ flex: "none", display: "block" }}
            aria-hidden
          >
            <path d="M12 3 1 21h22L12 3z" fill="#f03e3e" />
            <path d="M12 10v5" stroke="#ffffff" strokeWidth={2} strokeLinecap="round" />
            <circle cx={12} cy={18} r={1.3} fill="#ffffff" />
          </svg>
          <Text fz={18} fw={600} lh={1.35} c="#f03e3e" style={{ margin: 0 }}>
            Discard changes?
          </Text>
        </Group>
        <Text fz={15} lh={1.5} c="#c9c9c9" style={{ margin: 0 }}>
          {COPY[kind]}
        </Text>
        <Group justify="flex-end" gap={12} mt={12} wrap="nowrap">
          <Button
            variant="outline"
            radius={10}
            fz={15}
            lh={1.4}
            px={16}
            py={10}
            onClick={onKeepEditing}
            styles={{
              root: { borderColor: "#424242", color: "#c9c9c9", background: "transparent" },
              label: { fontWeight: 400 },
            }}
          >
            Keep editing
          </Button>
          <Button
            radius={10}
            fz={15}
            fw={600}
            lh={1.4}
            px={16}
            py={10}
            onClick={() => void onDiscard()}
            styles={{
              root: { background: "#f03e3e", border: "1px solid #f03e3e", color: "#ffffff" },
            }}
          >
            Discard
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
