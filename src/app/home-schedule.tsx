"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ActionIcon, Box, Group, Loader, Text, UnstyledButton } from "@mantine/core";
import { DayView, ScheduleHeader, type ScheduleEventData } from "@mantine/schedule";
import { useCategories, useSeries, useTemplateBlocks } from "@/db/hooks";
import { addDays, effectiveForDate, todayString } from "@/db/recurrence";
import { formatClockForInput } from "@/components/schedule/template-data";
import { foregroundForHex } from "@/components/schedule/time-block";

// HH:mm:ss for a Date, from its local time fields.
function toTimeString(d: Date): string {
  const h = String(d.getHours()).padStart(2, "0");
  const m = String(d.getMinutes()).padStart(2, "0");
  const s = String(d.getSeconds()).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

const SPACING_BLOCK = 24;
const SPACING_INLINE = 16;

export default function HomeSchedule() {
  const router = useRouter();
  const [date, setDate] = useState(() => todayString());
  const [startScrollTime] = useState(() => toTimeString(new Date()));

  const { series, isPending: seriesPending, error: seriesError } = useSeries();
  const { categories } = useCategories();

  const effective = useMemo(() => effectiveForDate(date, series), [date, series]);
  const { blocks, isPending: blocksPending } = useTemplateBlocks(effective?.templateId ?? null);

  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const events: ScheduleEventData[] = useMemo(() => {
    if (!effective) return [];
    return blocks.map((block) => {
      const hex = categoryById.get(block.categoryId)?.hex ?? "#424242";
      return {
        id: block.id,
        title: block.title,
        start: `${date} ${formatClockForInput(block.startMinutes)}:00`,
        end: `${date} ${formatClockForInput(block.endMinutes)}:00`,
        color: hex,
      } satisfies ScheduleEventData;
    });
  }, [effective, blocks, categoryById, date]);

  const shiftDay = (days: number) => setDate(addDays(date, days));

  const isPending = seriesPending || (effective !== null && blocksPending);

  return (
    <Box
      h="100dvh"
      style={{
        background: "#000000",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      <Box
        style={{
          flex: 1,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
          paddingTop: SPACING_BLOCK,
          paddingInline: SPACING_INLINE,
          gap: 8,
        }}
      >
        <ScheduleHeader>
          <div
            className="mantine-ScheduleHeader-navigationGroup"
            style={{ display: "flex", gap: 8, flex: 1 }}
          >
            <ScheduleHeader.Previous onClick={() => shiftDay(-1)} />
            <ScheduleHeader.Control interactive={false} style={{ flex: 1 }}>
              <span key={date} className="fade-in" style={{ display: "inline-block" }}>
                {new Intl.DateTimeFormat("en-US", {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                }).format(new Date(`${date}T00:00:00`))}
              </span>
            </ScheduleHeader.Control>
            <ScheduleHeader.Next onClick={() => shiftDay(1)} />
          </div>
        </ScheduleHeader>

        {isPending ? (
          <Group justify="center" py={32} style={{ flex: 1 }}>
            <Loader type="dots" color="#ffffff" size="lg" aria-label="Loading schedule" />
          </Group>
        ) : seriesError ? (
          <Text
            fz={15}
            c="#f03e3e"
            className="message-enter"
            style={{ margin: 0, padding: "24px 0" }}
          >
            Could not load schedule: {seriesError.message}
          </Text>
        ) : !effective ? (
          <Box
            className="screen-reveal"
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 16,
            }}
          >
            <Text fz={16} c="#c9c9c9" style={{ margin: 0 }}>
              No schedule for this day.
            </Text>
            <UnstyledButton
              type="button"
              onClick={() => router.push("/schedule/apply", { transitionTypes: ["nav-forward"] })}
              style={{
                height: 44,
                padding: "0 18px",
                borderRadius: 10,
                border: "1px solid #424242",
                background: "#ffffff",
                color: "#000000",
                fontFamily: "inherit",
                fontSize: 15,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Apply template
            </UnstyledButton>
          </Box>
        ) : (
          <Box className="screen-reveal" style={{ flex: 1, minHeight: 0 }}>
            <DayView
              date={date}
              events={events}
              startTime="00:00:00"
              endTime="24:00:00"
              startScrollTime={startScrollTime}
              intervalMinutes={30}
              slotHeight={60}
              withHeader={false}
              withAllDaySlot={false}
              withCurrentTimeIndicator={true}
              scrollAreaProps={{
                mah: "calc(100dvh - 152px)",
                scrollbars: "y",
                overscrollBehavior: "contain",
                styles: {
                  viewport: { touchAction: "pan-y" },
                },
              }}
              styles={{
                dayView: { flex: 1, width: "100%" },
                event: { pointerEvents: "none" },
              }}
              // Mantine's `color` prop only accepts theme color keys; our
              // categories are arbitrary hex. Render the tile ourselves with
              // the same readable palette the template editor uses.
              renderEvent={(event, props) => {
                const bg = typeof event.color === "string" ? event.color : "#424242";
                return (
                  <button
                    {...props}
                    type="button"
                    style={{
                      ...props.style,
                      background: bg,
                      color: foregroundForHex(bg),
                      border: 0,
                      borderRadius: 12,
                      padding: "6px 8px",
                      fontFamily: "inherit",
                      textAlign: "left",
                      overflow: "hidden",
                      pointerEvents: "none",
                    }}
                  >
                    <span
                      style={{
                        display: "block",
                        fontSize: 12,
                        fontWeight: 600,
                        lineHeight: 1.25,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {event.title}
                    </span>
                  </button>
                );
              }}
            />
          </Box>
        )}
      </Box>

      <Group
        h={64}
        justify="space-between"
        align="center"
        px={16}
        wrap="nowrap"
        style={{
          background: "#000000",
          borderTop: "1px solid #424242",
          flex: "none",
        }}
      >
        <ActionIcon
          radius={10}
          size={44}
          aria-label="Open database"
          onClick={() => router.push("/database", { transitionTypes: ["nav-forward"] })}
          style={{ background: "#ffffff", border: "1px solid #424242" }}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            style={{ width: 22, height: 22, display: "block" }}
            aria-hidden
          >
            <ellipse cx="12" cy="5" rx="8" ry="3" stroke="#000000" strokeWidth={2} />
            <path
              d="M4 5v14c0 1.66 3.58 3 8 3s8-1.34 8-3V5M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3"
              stroke="#000000"
              strokeWidth={2}
            />
          </svg>
        </ActionIcon>
        <ActionIcon
          radius={10}
          size={44}
          aria-label="Open calendar"
          onClick={() => router.push("/schedule/apply", { transitionTypes: ["nav-forward"] })}
          style={{ background: "#ffffff", border: "1px solid #424242" }}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            style={{ width: 22, height: 22, display: "block" }}
            aria-hidden
          >
            <rect x="3" y="5" width="18" height="16" rx="2" stroke="#000000" strokeWidth={2} />
            <path
              d="M3 10h18M8 3v4M16 3v4"
              stroke="#000000"
              strokeWidth={2}
              strokeLinecap="round"
            />
          </svg>
        </ActionIcon>
      </Group>
    </Box>
  );
}
