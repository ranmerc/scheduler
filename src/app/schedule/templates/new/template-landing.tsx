"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Box, Group, Text } from "@mantine/core";
import { useForm } from "react-hook-form";
import LandingBottomBar from "@/components/schedule/landing-bottom-bar";
import NameField from "@/components/schedule/name-field";
import {
  scheduleTemplateSchema,
  type ScheduleTemplateValues,
} from "@/components/schedule/schedule-schema";

type TemplateLandingProps = {
  initialName?: string;
  onContinue: (values: ScheduleTemplateValues) => Promise<void> | void;
};

// Step 1 of /schedule/templates/new: name the schedule (Zod + RHF).
// Placeholder is just a placeholder — never saved as the name.
export default function TemplateLanding({ initialName = "", onContinue }: TemplateLandingProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isValid, isSubmitting },
  } = useForm<ScheduleTemplateValues>({
    resolver: zodResolver(scheduleTemplateSchema),
    defaultValues: { name: initialName },
    mode: "onChange",
  });

  const submit = handleSubmit(async (values) => {
    await onContinue(values);
  });
  return (
    <>
      <Group h={56} px={16} align="center" wrap="nowrap" style={{ color: "#ffffff" }}>
        <Text component="h1" fz={20} fw={600} lh={1.3} style={{ margin: 0 }}>
          Scheduler
        </Text>
      </Group>

      <Box
        component="form"
        id="schedule-template-name-form"
        onSubmit={(event) => void submit(event)}
        style={{
          flex: 1,
          minHeight: 0,
          paddingInline: 16,
          paddingTop: 8,
          overflow: "hidden",
        }}
      >
        <Group align="flex-start" gap={12} wrap="nowrap">
          <Box style={{ width: 52, flex: "none", position: "relative", height: 52 }}>
            <Text
              fz={15}
              lh={1.3}
              c="#c9c9c9"
              style={{
                position: "absolute",
                right: 0,
                top: 14,
                whiteSpace: "nowrap",
                margin: 0,
              }}
            >
              Name
            </Text>
          </Box>
          <Box style={{ flex: 1, minWidth: 0 }}>
            <NameField placeholder="Weekends" error={errors.name?.message} {...register("name")} />
          </Box>
        </Group>
      </Box>

      <LandingBottomBar
        onContinue={isValid && !isSubmitting ? () => void submit() : undefined}
        loading={isSubmitting}
      />
    </>
  );
}
