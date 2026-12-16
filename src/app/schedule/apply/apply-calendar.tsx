"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  Box,
  Group,
  Loader,
  Modal,
  NumberInput,
  Stack,
  Text,
  Transition,
  UnstyledButton,
} from "@mantine/core";
import { MonthView, ScheduleHeader, type ScheduleEventData } from "@mantine/schedule";

import TemplateCard from "@/components/schedule/template-card";
import FieldLabel from "@/components/schedule/field-label";
import SelectField from "@/components/schedule/select-field";
import ListingBottomBar from "@/components/schedule/listing-bottom-bar";
import { formatDuration } from "@/components/schedule/template-data";
import { useVisualViewportHeight } from "@/components/schedule/use-visual-viewport-height";
import { useSeries, useTemplateSummaries, queryKeys } from "@/db/hooks";
import { createSeries, deleteSeries } from "@/db/mutations";
import {
  effectiveForDate,
  formatDate,
  isPast,
  monthGrid,
  monthWeekdayOf,
  parseDate,
  repeatSummary,
  todayString,
  weekdayOf,
  type EffectiveDay,
  type Freq,
} from "@/db/recurrence";

type Step = "month" | "picker" | "repeat";

const PILL_LABELS: Record<number, string> = {
  0: "S",
  1: "M",
  2: "T",
  3: "W",
  4: "T",
  5: "F",
  6: "S",
};
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const WEEKDAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const NUMBER_INPUT_STYLES = {
  input: {
    background: "#000000",
    border: "1px solid #424242",
    borderRadius: 12,
    color: "#ffffff",
    fontSize: 16,
    lineHeight: 1.4,
    minHeight: 52,
    textAlign: "center" as const,
  },
};

function metaFor(blockCount: number, totalMinutes: number): string {
  const noun = blockCount === 1 ? "block" : "blocks";
  return `${blockCount} ${noun} · ${formatDuration(totalMinutes)} filled`;
}

function shiftMonth(y: number, m: number, delta: number): { y: number; m: number } {
  const total = y * 12 + (m - 1) + delta;
  return { y: Math.floor(total / 12), m: (total % 12) + 1 };
}

function formatSheetDate(date: string): string {
  const { y, m, d } = parseDate(date);
  const wd = WEEKDAY_NAMES[weekdayOf(date)];
  const mon = MONTH_NAMES[m - 1]?.slice(0, 3);
  return `${wd}, ${mon} ${d}, ${y}`;
}

export default function ApplyCalendar() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const viewportHeight = useVisualViewportHeight();
  const today = useMemo(() => todayString(), []);
  const todayParts = parseDate(today);

  const { series, isPending: seriesPending, error: seriesError } = useSeries();
  const { templates, isPending: templatesPending } = useTemplateSummaries();

  const [viewY, setViewY] = useState(todayParts.y);
  const [viewM, setViewM] = useState(todayParts.m);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [lastSheetDate, setLastSheetDate] = useState<string | null>(null);
  const [step, setStep] = useState<Step>("month");
  const [sheetMode, setSheetMode] = useState<"view" | "change">("view");
  const [removeOpen, setRemoveOpen] = useState(false);
  const [pickedTemplateId, setPickedTemplateId] = useState<string | null>(null);
  const [repeatFreq, setRepeatFreq] = useState<Freq>("none");
  const [repeatWeekdays, setRepeatWeekdays] = useState<number[]>([]);
  const [repeatInterval, setRepeatInterval] = useState("1");
  const [limitMode, setLimitMode] = useState<"none" | "count" | "until">("none");
  const [limitCount, setLimitCount] = useState("5");
  const [limitUntil, setLimitUntil] = useState(today);
  const [monthOrdinal, setMonthOrdinal] = useState<string>("1");
  const [actionError, setActionError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const templateById = useMemo(() => new Map(templates.map((t) => [t.id, t])), [templates]);

  const effectiveByDate = useMemo(() => {
    const map = new Map<string, EffectiveDay>();
    for (const date of monthGrid(viewY, viewM)) {
      const eff = effectiveForDate(date, series);
      if (eff) map.set(date, eff);
    }
    return map;
  }, [viewY, viewM, series]);

  // MonthView takes one date; our nav state is (year, month).
  const viewDate = formatDate(viewY, viewM, 1);
  const viewMonthPrefix = viewDate.slice(0, 7);

  // Applied templates as MonthView events: one per applied (non-past) day,
  // rendered as the small template-name label inside the day cell.
  const monthEvents = useMemo<ScheduleEventData[]>(() => {
    const out: ScheduleEventData[] = [];
    for (const date of monthGrid(viewY, viewM)) {
      if (isPast(date, today)) continue;
      const eff = effectiveByDate.get(date);
      const tpl = eff ? templateById.get(eff.templateId) : undefined;
      if (!eff || !tpl) continue;
      out.push({
        id: `${date}-${eff.seriesId}`,
        title: tpl.name,
        // A timed slot (not a full day): MonthView renders full-day events
        // as week-wide all-day bars, while timed events render as the small
        // per-cell chip the design calls for.
        start: `${date} 12:00:00`,
        end: `${date} 12:01:00`,
        color: "#530f27",
      });
    }
    return out;
  }, [viewY, viewM, today, effectiveByDate, templateById]);

  // Day-cell props: past days are disabled (ended days are inert), applied
  // days tinted, today emphasized, selected day outlined.
  const getDayProps = (date: string) => {
    const past = isPast(date, today);
    const isToday = date === today;
    const isSelected = date === selectedDate;
    const outside = date.slice(0, 7) !== viewMonthPrefix;
    const applied = effectiveByDate.has(date) && !past;
    return {
      "aria-label": formatSheetDate(date),
      disabled: past,
      style: {
        boxShadow: isSelected ? "inset 0 0 0 2px #f03e3e" : undefined,
        background: applied ? (isToday || isSelected ? "#530f27" : "#2e1220") : "#000000",
        color: past ? "#6b6b6b" : outside ? "#8b8b8b" : "#ffffff",
        opacity: past ? 0.45 : outside ? 0.7 : 1,
        pointerEvents: past ? "none" : "auto",
        fontWeight: isToday ? 600 : 400,
      } satisfies CSSProperties,
    };
  };

  // MonthView's default cell is 52px + one 24px event row (76px), which
  // leaves ~200px of dead space above the bottom bar on a phone. Size the
  // six consistent weeks to the available height instead.
  const monthCellHeight = Math.max(
    64,
    Math.floor(((viewportHeight > 0 ? viewportHeight : 915) - 205) / 6),
  );

  const selectedEffective = selectedDate ? effectiveForDate(selectedDate, series) : null;
  const selectedWeekdayName = selectedDate ? WEEKDAY_NAMES[weekdayOf(selectedDate)] : "";
  // Keep rendering the last day's sheet while its slide-out transition runs.
  const sheetDate = selectedDate ?? lastSheetDate;
  const sheetEffective = sheetDate ? effectiveForDate(sheetDate, series) : null;
  const sheetTemplate = sheetEffective ? templateById.get(sheetEffective.templateId) : undefined;
  const monthWeekdayOptions = [
    { value: "1", label: `1st ${selectedWeekdayName}` },
    { value: "2", label: `2nd ${selectedWeekdayName}` },
    { value: "3", label: `3rd ${selectedWeekdayName}` },
    { value: "4", label: `4th ${selectedWeekdayName}` },
    { value: "-1", label: `Last ${selectedWeekdayName}` },
  ];

  const invalidateSchedule = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.series });
  };

  const openDay = (date: string) => {
    if (isPast(date, today)) return;
    setSelectedDate(date);
    setLastSheetDate(date);
    setSheetMode("view");
    setActionError(null);
    setStep("month");
  };

  const startApply = (mode: "view" | "change") => {
    setSheetMode(mode);
    setPickedTemplateId(null);
    setActionError(null);
    setStep("picker");
  };

  const pickTemplate = (id: string) => {
    setPickedTemplateId(id);
    const d = selectedDate ?? today;
    setRepeatWeekdays([weekdayOf(d)]);
    setRepeatInterval("1");
    setLimitMode("none");
    setLimitCount("5");
    setLimitUntil(today);
    setMonthOrdinal(monthWeekdayOf(d).split(":")[0] ?? "1");
    setStep("repeat");
  };

  const goBack = () => {
    setActionError(null);
    if (step === "repeat") setStep("picker");
    else if (step === "picker") {
      setStep("month");
      setSheetMode("view");
    } else if (sheetMode === "change" || selectedDate) {
      setSelectedDate(null);
      setSheetMode("view");
    } else {
      router.push("/", { transitionTypes: ["nav-back"] });
    }
  };

  const saveApply = async () => {
    if (!selectedDate || !pickedTemplateId || saving) return;
    setSaving(true);
    setActionError(null);
    try {
      const interval = Math.max(1, Number.parseInt(repeatInterval, 10) || 1);
      let weekdayMask: number | null = null;
      if (repeatFreq === "weekly") {
        weekdayMask = repeatWeekdays.reduce((acc, wd) => acc | (1 << wd), 0);
      }
      const isMonthRepeat = repeatFreq === "monthly" || repeatFreq === "yearly";
      const monthMode = isMonthRepeat ? "weekday" : null;
      const monthWeekday = isMonthRepeat
        ? `${monthOrdinal || "1"}:${weekdayOf(selectedDate)}`
        : null;
      const occurrences =
        limitMode === "count" ? Math.max(1, Number.parseInt(limitCount, 10) || 1) : null;
      const untilDate = limitMode === "until" ? limitUntil : null;

      // Change replaces the occurring series (deleted, then new series);
      // on a future collision the new series simply wins by latest
      // start_date.
      if (sheetMode === "change" && selectedEffective) {
        await deleteSeries(selectedEffective.series.id);
      }
      await createSeries({
        templateId: pickedTemplateId,
        startDate: selectedDate,
        freq: repeatFreq,
        interval,
        weekdayMask,
        monthMode,
        monthWeekday,
        untilDate,
        occurrences,
      });
      await invalidateSchedule();
      setStep("month");
      setSheetMode("view");
      setPickedTemplateId(null);
      setSelectedDate(null);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : String(error));
    } finally {
      setSaving(false);
    }
  };

  // Removal is series-wise: the applied series is deleted, so every
  // occurrence disappears (a non-repeating series is just that one day).
  const confirmRemove = async () => {
    if (!selectedEffective) return;
    setRemoveOpen(false);
    try {
      await deleteSeries(selectedEffective.series.id);
      await invalidateSchedule();
      setSelectedDate(null);
      setSheetMode("view");
    } catch (error) {
      setActionError(error instanceof Error ? error.message : String(error));
    }
  };

  const sheetOpen = step === "month" && selectedDate !== null;
  const pickedTemplate = pickedTemplateId ? templateById.get(pickedTemplateId) : undefined;
  const nextDisabled = saving || (repeatFreq === "weekly" && repeatWeekdays.length === 0);

  return (
    <Box
      h={viewportHeight > 0 ? viewportHeight : "100dvh"}
      style={{
        background: "#000000",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        position: "relative",
      }}
    >
      <Group h={56} gap={8} px={16} wrap="nowrap" style={{ color: "#ffffff", flex: "none" }}>
        <Text
          key={step === "month" ? "month" : "apply"}
          component="h1"
          fz={20}
          fw={600}
          lh={1.3}
          className="fade-in"
          style={{ flex: 1, whiteSpace: "nowrap", overflow: "hidden", margin: 0 }}
        >
          {step === "month" ? "Schedule" : "Apply template"}
        </Text>
      </Group>

      {step !== "month" ? (
        <Box
          key={step}
          className="step-enter"
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: "auto",
            paddingInline: 16,
            paddingTop: 8,
            paddingBottom: 24,
          }}
        >
          {step === "picker" ? (
            <Stack gap={12} className="stagger-list">
              {templatesPending ? (
                <Group justify="center" py={32}>
                  <Loader type="dots" color="#ffffff" size="lg" aria-label="Loading templates" />
                </Group>
              ) : templates.length === 0 ? (
                <Text fz={15} c="#c9c9c9" style={{ margin: 0 }}>
                  Create a new template to apply.
                </Text>
              ) : (
                templates.map((template) => (
                  <TemplateCard
                    key={template.id}
                    name={template.name}
                    meta={metaFor(template.blockCount, template.totalMinutes)}
                    onClick={() => pickTemplate(template.id)}
                  />
                ))
              )}
            </Stack>
          ) : (
            <Stack gap={24}>
              <Stack gap={8}>
                <FieldLabel text="Template" />
                {pickedTemplate ? (
                  <TemplateCard
                    name={pickedTemplate.name}
                    meta={metaFor(pickedTemplate.blockCount, pickedTemplate.totalMinutes)}
                  />
                ) : null}
              </Stack>

              <Stack gap={8}>
                <FieldLabel text="Repeat" />
                <SelectField
                  aria-label="Repeat"
                  value={repeatFreq}
                  onChange={(value) => {
                    if (value) setRepeatFreq(value as Freq);
                  }}
                  data={[
                    { value: "none", label: "Do not repeat" },
                    { value: "daily", label: "Daily" },
                    { value: "weekly", label: "Weekly" },
                    { value: "monthly", label: "Monthly" },
                    { value: "yearly", label: "Yearly" },
                  ]}
                />
              </Stack>

              {repeatFreq !== "none" ? (
                <Group align="center" gap={12} wrap="nowrap">
                  <FieldLabel text="Every" />
                  <NumberInput
                    aria-label="Every"
                    value={repeatInterval}
                    onChange={(value) => setRepeatInterval(String(value))}
                    min={1}
                    max={999}
                    hideControls
                    w={88}
                    styles={NUMBER_INPUT_STYLES}
                  />
                  <Text fz={15} c="#c9c9c9" style={{ margin: 0 }}>
                    {
                      {
                        daily: "days",
                        weekly: "weeks",
                        monthly: "months",
                        yearly: "years",
                        none: "",
                      }[repeatFreq]
                    }
                  </Text>
                </Group>
              ) : null}

              {repeatFreq === "weekly" ? (
                <Stack gap={8}>
                  <FieldLabel text="Days" />
                  <Group gap={6} wrap="nowrap">
                    {[1, 2, 3, 4, 5, 6, 0].map((wd) => {
                      const active = repeatWeekdays.includes(wd);
                      return (
                        <UnstyledButton
                          key={wd}
                          type="button"
                          aria-label={WEEKDAY_NAMES[wd]}
                          aria-pressed={active}
                          onClick={() =>
                            setRepeatWeekdays((prev) =>
                              prev.includes(wd) ? prev.filter((x) => x !== wd) : [...prev, wd],
                            )
                          }
                          style={{
                            flex: 1,
                            minWidth: 0,
                            height: 44,
                            borderRadius: 999,
                            border: "1px solid #424242",
                            background: active ? "#ffffff" : "#000000",
                            color: active ? "#000000" : "#ffffff",
                            fontFamily: "inherit",
                            fontSize: 14,
                            fontWeight: 600,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          {PILL_LABELS[wd]}
                        </UnstyledButton>
                      );
                    })}
                  </Group>
                </Stack>
              ) : null}

              {repeatFreq === "monthly" || repeatFreq === "yearly" ? (
                <Stack gap={8}>
                  <FieldLabel text="When" />
                  <SelectField
                    aria-label="When"
                    value={monthOrdinal}
                    onChange={(value) => {
                      if (value) setMonthOrdinal(value);
                    }}
                    data={monthWeekdayOptions}
                  />
                </Stack>
              ) : null}

              {repeatFreq !== "none" ? (
                <Stack gap={8}>
                  <FieldLabel text="Limit" />
                  <SelectField
                    aria-label="Limit"
                    value={limitMode}
                    onChange={(value) => {
                      if (value) setLimitMode(value as "none" | "count" | "until");
                    }}
                    data={[
                      { value: "none", label: "No limit" },
                      { value: "count", label: `Ends after ${limitCount} times` },
                      { value: "until", label: `Until ${limitUntil}` },
                    ]}
                  />
                  {limitMode === "count" ? (
                    <Group align="center" gap={12} wrap="nowrap">
                      <NumberInput
                        aria-label="Times"
                        value={limitCount}
                        onChange={(value) => setLimitCount(String(value))}
                        min={1}
                        max={999}
                        hideControls
                        w={88}
                        styles={NUMBER_INPUT_STYLES}
                      />
                      <Text fz={15} c="#c9c9c9" style={{ margin: 0 }}>
                        times
                      </Text>
                    </Group>
                  ) : null}
                </Stack>
              ) : null}

              {actionError ? (
                <Text fz={15} c="#f03e3e" style={{ margin: 0 }}>
                  {actionError}
                </Text>
              ) : null}
            </Stack>
          )}
        </Box>
      ) : null}

      {step === "month" ? (
        <Box
          style={{
            flex: 1,
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
            paddingInline: 16,
            paddingBottom: 8,
          }}
        >
          <ScheduleHeader>
            <ScheduleHeader.Previous
              aria-label="Previous month"
              onClick={() => {
                const p = shiftMonth(viewY, viewM, -1);
                setViewY(p.y);
                setViewM(p.m);
              }}
            />
            <ScheduleHeader.Control interactive={false} style={{ flex: 1 }}>
              {MONTH_NAMES[viewM - 1]} {viewY}
            </ScheduleHeader.Control>
            <ScheduleHeader.Next
              aria-label="Next month"
              onClick={() => {
                const p = shiftMonth(viewY, viewM, 1);
                setViewY(p.y);
                setViewM(p.m);
              }}
            />
          </ScheduleHeader>

          {seriesPending || templatesPending ? (
            <Group justify="center" py={32}>
              <Loader type="dots" color="#ffffff" size="lg" aria-label="Loading schedule" />
            </Group>
          ) : seriesError ? (
            <Text fz={15} c="#f03e3e" style={{ margin: 0 }}>
              Could not load schedule: {seriesError.message}
            </Text>
          ) : (
            <Box
              key={`${viewY}-${viewM}`}
              className="month-enter"
              style={{ flex: 1, minHeight: 0 }}
            >
              <MonthView
                date={viewDate}
                onDateChange={(value) => {
                  const p = parseDate(value);
                  setViewY(p.y);
                  setViewM(p.m);
                }}
                withHeader={false}
                consistentWeeks
                firstDayOfWeek={0}
                weekdayFormat={(value) =>
                  ["S", "M", "T", "W", "T", "F", "S"][weekdayOf(value.slice(0, 10))] ?? "S"
                }
                highlightToday
                withOutsideDays
                maxEventsPerDay={1}
                onDayClick={(date) => openDay(date)}
                getDayProps={getDayProps}
                events={monthEvents}
                renderEvent={(event, props) => (
                  // MonthView positions each segment through `props.style`
                  // (absolute left/width/row); it must be preserved. Only the
                  // chip chrome is replaced with the design's small label.
                  <button
                    {...props}
                    type="button"
                    style={{
                      ...props.style,
                      background: "transparent",
                      border: 0,
                      padding: 0,
                      fontFamily: "inherit",
                      fontSize: 9,
                      lineHeight: 1.1,
                      color: "#f6c1d9",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      textAlign: "left",
                      display: "flex",
                      alignItems: "flex-start",
                      pointerEvents: "none",
                    }}
                  >
                    {event.title}
                  </button>
                )}
                style={{
                  "--min-day-width": "0px",
                  "--month-view-border-color": "#424242",
                  "--month-view-max-events": "1",
                }}
                styles={{
                  monthView: { background: "transparent", padding: 0 },
                  monthViewWeekday: {
                    color: "#c9c9c9",
                    fontSize: 13,
                    textTransform: "none",
                  },
                  monthViewDay: {
                    background: "#000000",
                    color: "#ffffff",
                    fontSize: 15,
                    height: monthCellHeight,
                    transition:
                      "background-color 150ms ease, box-shadow 150ms ease, color 150ms ease",
                  },
                  monthViewDayLabel: {
                    fontSize: 15,
                    // Today uses Mantine's primary-filled tokens; retint them
                    // to the design's subtle chip instead of theme blue.
                    "--mantine-primary-color-filled": "#262626",
                    "--mantine-primary-color-contrast": "#ffffff",
                  },
                }}
                scrollAreaProps={{ mah: "100%", scrollbars: "y" }}
              />
            </Box>
          )}
        </Box>
      ) : null}

      <ListingBottomBar
        onBack={goBack}
        action={
          step === "repeat" ? (
            <UnstyledButton
              type="button"
              disabled={nextDisabled}
              aria-busy={saving || undefined}
              onClick={() => void saveApply()}
              style={{
                height: 44,
                padding: "0 18px",
                borderRadius: 10,
                border: "1px solid #424242",
                background:
                  repeatFreq === "weekly" && repeatWeekdays.length === 0 ? "#262626" : "#ffffff",
                color:
                  repeatFreq === "weekly" && repeatWeekdays.length === 0 ? "#6b6b6b" : "#000000",
                fontFamily: "inherit",
                fontSize: 15,
                fontWeight: 600,
                cursor: nextDisabled ? "not-allowed" : "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              {saving ? <Loader size={16} color="#000000" aria-hidden /> : null}
              {saving ? "Applying…" : "Apply"}
            </UnstyledButton>
          ) : step === "picker" && !templatesPending && templates.length === 0 ? (
            <UnstyledButton
              type="button"
              onClick={() =>
                router.push("/schedule/templates/new", { transitionTypes: ["nav-forward"] })
              }
              style={{
                height: 44,
                padding: "0 14px",
                borderRadius: 10,
                border: "1px solid #424242",
                background: "#ffffff",
                color: "#000000",
                fontFamily: "inherit",
                fontSize: 14,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Create Template
            </UnstyledButton>
          ) : undefined
        }
      />

      <Box
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 20,
          pointerEvents: sheetOpen ? "auto" : "none",
        }}
      >
        <Transition mounted={sheetOpen} transition="fade" duration={180} timingFunction="ease">
          {(styles) => (
            <UnstyledButton
              type="button"
              aria-label="Close day"
              onClick={() => setSelectedDate(null)}
              style={{
                position: "absolute",
                inset: 0,
                background: "rgba(0,0,0,0.72)",
                cursor: "pointer",
                ...styles,
              }}
            />
          )}
        </Transition>
        <Transition
          mounted={sheetOpen}
          transition="slide-up"
          duration={240}
          timingFunction="cubic-bezier(0.22, 1, 0.36, 1)"
        >
          {(styles) => (
            <Box
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 0,
                ...styles,
                background: "#111111",
                borderTop: "1px solid #424242",
                borderRadius: "16px 16px 0 0",
                padding: 24,
                boxShadow: "0 -12px 40px rgba(0, 0, 0, 0.45)",
              }}
            >
              {sheetDate ? (
                <Stack gap={12}>
                  <Text fz={18} fw={600} c="#ffffff" style={{ margin: 0 }}>
                    {formatSheetDate(sheetDate)}
                  </Text>
                  {sheetEffective && sheetTemplate ? (
                    <>
                      <Text fz={15} c="#c9c9c9" style={{ margin: 0 }}>
                        {sheetTemplate.name} · {repeatSummary(sheetEffective.series)}
                      </Text>
                      <Stack gap={0}>
                        <SheetRow
                          label="Edit template"
                          icon="✎"
                          onClick={() =>
                            router.push(`/schedule/templates/edit?id=${sheetTemplate.id}`, {
                              transitionTypes: ["nav-forward"],
                            })
                          }
                        />
                        <SheetRow
                          label="Change template"
                          icon="⇄"
                          onClick={() => startApply("change")}
                        />
                        <SheetRow
                          label="Remove series"
                          icon="⌫"
                          danger
                          onClick={() => setRemoveOpen(true)}
                        />
                      </Stack>
                    </>
                  ) : (
                    <>
                      <Text fz={15} c="#c9c9c9" style={{ margin: 0 }}>
                        No schedule
                      </Text>
                      <SheetRow
                        label="Apply template"
                        icon="＋"
                        onClick={() => startApply("view")}
                      />
                    </>
                  )}
                  {actionError ? (
                    <Text fz={15} c="#f03e3e" className="message-enter" style={{ margin: 0 }}>
                      {actionError}
                    </Text>
                  ) : null}
                </Stack>
              ) : null}
            </Box>
          )}
        </Transition>
      </Box>

      <Modal
        opened={removeOpen}
        onClose={() => setRemoveOpen(false)}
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
              Remove series?
            </Text>
          </Group>
          <Text fz={15} lh={1.5} c="#c9c9c9" style={{ margin: 0 }}>
            This removes the template from every day in the series.
          </Text>
          <Group justify="flex-end" gap={12} mt={12} wrap="nowrap">
            <UnstyledButton
              type="button"
              onClick={() => setRemoveOpen(false)}
              style={{
                background: "none",
                border: "1px solid #424242",
                borderRadius: 10,
                color: "#c9c9c9",
                fontFamily: "inherit",
                fontSize: 15,
                lineHeight: 1.4,
                padding: "10px 16px",
                cursor: "pointer",
              }}
            >
              Cancel
            </UnstyledButton>
            <UnstyledButton
              type="button"
              onClick={() => void confirmRemove()}
              style={{
                background: "#f03e3e",
                border: "1px solid #f03e3e",
                borderRadius: 10,
                color: "#ffffff",
                fontFamily: "inherit",
                fontSize: 15,
                fontWeight: 600,
                lineHeight: 1.4,
                padding: "10px 16px",
                cursor: "pointer",
              }}
            >
              Remove
            </UnstyledButton>
          </Group>
        </Stack>
      </Modal>
    </Box>
  );
}

function SheetRow({
  label,
  icon,
  danger,
  onClick,
}: {
  label: string;
  icon: string;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <UnstyledButton
      type="button"
      onClick={onClick}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 14,
        width: "100%",
        padding: "14px 4px",
        borderBottom: "1px solid #262626",
        color: danger ? "#f03e3e" : "#ffffff",
        fontFamily: "inherit",
        fontSize: 16,
        lineHeight: 1.4,
        textAlign: "left",
        cursor: "pointer",
      }}
    >
      <span style={{ width: 22, textAlign: "center", flex: "none" }} aria-hidden>
        {icon}
      </span>
      <span>{label}</span>
    </UnstyledButton>
  );
}
