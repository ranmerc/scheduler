"use client";

import { Suspense, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  Accordion,
  ActionIcon,
  Box,
  Button,
  Checkbox,
  Group,
  Loader,
  PasswordInput,
  Stack,
  Text,
  TextInput,
  UnstyledButton,
} from "@mantine/core";
import { useVisualViewportHeight } from "@/components/schedule/use-visual-viewport-height";
import { LoadingScreen } from "@/components/ui/loading";
import {
  clearCredentials,
  getCredentials,
  isSetupCompleted,
  markSetupCompleted,
  setCredentials,
} from "@/db/credentials";
import {
  credentialsChanged,
  getDiagnostics,
  getServerSyncSnapshot,
  getSyncSnapshot,
  subscribeSync,
  syncNow,
  startSyncLoop,
} from "@/db/sync";

type View = "choice" | "local" | "turso";

const BACK_ICON_PATH = "M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z";
const CHEV_ICON_PATH = "M9 6l6 6-6 6";

function Chevron() {
  return (
    <svg viewBox="0 0 24 24" width={18} height={18} fill="none" aria-hidden>
      <path
        d={CHEV_ICON_PATH}
        stroke="#c9c9c9"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function BackIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width={22}
      height={22}
      fill="none"
      style={{ display: "block" }}
      aria-hidden
    >
      <path d={BACK_ICON_PATH} fill="#ffffff" />
    </svg>
  );
}

function formatTime(ms: number | null): string {
  if (ms == null) return "—";
  return new Date(ms).toLocaleString();
}

function formatBytes(n: number | null): string {
  if (n == null) return "—";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

const inputStyles = {
  label: { color: "#c9c9c9", marginBottom: 6 },
  input: {
    background: "#000000",
    border: "1px solid #424242",
    borderRadius: 12,
    color: "#ffffff",
    fontSize: 16,
    minHeight: 52,
  },
};

function BottomBar({ onBack, children }: { onBack?: () => void; children: React.ReactNode }) {
  return (
    <Group
      mih={64}
      justify="space-between"
      align="center"
      px={12}
      py={8}
      wrap="wrap"
      style={{
        background: "#000000",
        borderTop: "1px solid #424242",
        flex: "none",
        rowGap: 8,
      }}
    >
      {onBack ? (
        <ActionIcon
          variant="transparent"
          color="#ffffff"
          size={44}
          aria-label="Back"
          onClick={onBack}
          style={{ flex: "none" }}
        >
          <BackIcon />
        </ActionIcon>
      ) : (
        <span />
      )}
      <Group gap={8} wrap="wrap" justify="flex-end" style={{ flex: "1 1 auto", minWidth: 0 }}>
        {children}
      </Group>
    </Group>
  );
}

function DiagnosticsAccordion() {
  const mounted = useSyncExternalStore(
    (cb) => {
      queueMicrotask(cb);
      return () => undefined;
    },
    () => true,
    () => false,
  );
  const diagnostics = mounted ? getDiagnostics() : null;
  const yesNo = (v: boolean | undefined) => (v == null ? "…" : v ? "yes" : "no");
  return (
    <Accordion
      variant="default"
      styles={{
        root: { borderTop: "1px solid #424242" },
        item: { borderBottom: "1px solid #424242" },
        control: { padding: "10px 4px", minHeight: 44 },
        label: { fontSize: 16, fontWeight: 600, color: "#ffffff" },
        chevron: { color: "#c9c9c9" },
        panel: { padding: "0 4px" },
        content: { fontSize: 14, lineHeight: 1.6, color: "#c9c9c9", paddingBottom: 14 },
      }}
    >
      <Accordion.Item value="diagnostics">
        <Accordion.Control>Diagnostics</Accordion.Control>
        <Accordion.Panel>
          Cross-origin isolated: {yesNo(diagnostics?.crossOriginIsolated)}
          <br />
          SharedArrayBuffer: {yesNo(diagnostics?.hasSharedArrayBuffer)}
          <br />
          OPFS: {yesNo(diagnostics?.hasOpfs)}
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  );
}

function SyncHealthAccordion() {
  const snapshot = useSyncExternalStore(subscribeSync, getSyncSnapshot, getServerSyncSnapshot);
  return (
    <Accordion
      variant="default"
      styles={{
        root: { borderTop: "1px solid #424242" },
        item: { borderBottom: "1px solid #424242" },
        control: { padding: "10px 4px", minHeight: 44 },
        label: { fontSize: 16, fontWeight: 600, color: "#ffffff" },
        chevron: { color: "#c9c9c9" },
        panel: { padding: "0 4px" },
        content: { fontSize: 14, lineHeight: 1.6, color: "#c9c9c9", paddingBottom: 14 },
      }}
    >
      <Accordion.Item value="health">
        <Accordion.Control>Sync health</Accordion.Control>
        <Accordion.Panel>
          Last pull: {formatTime(snapshot.lastPullAt)}
          <br />
          Last push: {formatTime(snapshot.lastPushAt)}
          <br />
          Pending changes: {snapshot.pendingOps ?? "—"}
          <br />
          Sent: {formatBytes(snapshot.networkSentBytes)} · Received:{" "}
          {formatBytes(snapshot.networkReceivedBytes)}
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  );
}

function DatabaseScreen() {
  const router = useRouter();
  const viewportHeight = useVisualViewportHeight();
  const snapshot = useSyncExternalStore(subscribeSync, getSyncSnapshot, getServerSyncSnapshot);
  const completed = isSetupCompleted();
  const [viewOverride, setViewOverride] = useState<View | null>(null);
  const [tursoFrom, setTursoFrom] = useState<View>("choice");
  const mounted = useSyncExternalStore(
    (cb) => {
      queueMicrotask(cb);
      return () => undefined;
    },
    () => true,
    () => false,
  );
  const initialView: View = getCredentials() ? "turso" : isSetupCompleted() ? "local" : "choice";
  const view = viewOverride ?? initialView;
  const setView = (next: View) => {
    if (next === "turso") setTursoFrom(view);
    const active = document.activeElement;
    if (active instanceof HTMLElement) active.blur();
    setViewOverride(next);
  };
  const [url, setUrl] = useState("");
  const [token, setToken] = useState("");
  const [remember, setRemember] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<"save" | "sync" | null>(null);
  const busy = busyAction !== null;
  const [savedOnce, setSavedOnce] = useState(() =>
    typeof window !== "undefined" ? getCredentials() : null,
  );
  const urlValue = url === "" && savedOnce ? savedOnce.url : url;
  const tokenValue = token === "" && savedOnce ? savedOnce.token : token;
  if (!mounted) {
    return (
      <Group justify="center" align="center" h="100dvh" style={{ background: "#000000" }}>
        <Loader type="dots" color="#ffffff" size="lg" aria-label="Loading database setup" />
      </Group>
    );
  }

  const shell = (title: string, body: React.ReactNode, bottom: React.ReactNode) => (
    <Box
      h={viewportHeight > 0 ? viewportHeight : "100dvh"}
      style={{
        background: "#000000",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      <Group h={56} px={16} align="center" wrap="nowrap" style={{ color: "#ffffff", flex: "none" }}>
        <Text
          key={title}
          component="h1"
          fz={20}
          fw={600}
          lh={1.3}
          className="fade-in"
          style={{ margin: 0 }}
        >
          {title}
        </Text>
      </Group>
      <Box
        key={view}
        className="step-enter"
        style={{
          flex: 1,
          minHeight: 0,
          paddingInline: 16,
          paddingTop: 8,
          paddingBottom: 24,
          overflowY: "auto",
        }}
      >
        {body}
      </Box>
      {bottom}
    </Box>
  );

  const completeSetup = () => {
    markSetupCompleted();
    void startSyncLoop();
  };

  if (view === "choice") {
    return shell(
      "Set up your database",
      <Stack gap={24}>
        <Stack gap={8}>
          <Text fz={15} lh={1.3} c="#c9c9c9" style={{ margin: 0 }}>
            Where should your schedules live?
          </Text>
          <Text fz={14} lh={1.55} c="#c9c9c9" style={{ margin: 0 }}>
            Keep them on this device, or sync them with Turso so they are backed up and available
            everywhere. You can change this later.
          </Text>
        </Stack>
        <Stack gap={12}>
          <UnstyledButton
            type="button"
            onClick={() => setView("local")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              width: "100%",
              padding: 16,
              border: "1px solid #424242",
              borderRadius: 12,
              background: "#000000",
              textAlign: "left",
            }}
          >
            <span style={{ flex: 1 }}>
              <Text fz={16} fw={600} lh={1.4} c="#ffffff" style={{ margin: 0 }}>
                On this device only
              </Text>
              <Text fz={13} lh={1.5} c="#c9c9c9" style={{ marginTop: 4 }}>
                No account. Data stays in this browser.
              </Text>
            </span>
            <Chevron />
          </UnstyledButton>
          <UnstyledButton
            type="button"
            onClick={() => setView("turso")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              width: "100%",
              padding: 16,
              border: "1px solid #f03e3e",
              borderRadius: 12,
              background: "#1b2864",
              textAlign: "left",
            }}
          >
            <span style={{ flex: 1 }}>
              <span
                style={{
                  display: "inline-block",
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  color: "#000000",
                  background: "#ffffff",
                  borderRadius: 999,
                  padding: "3px 8px",
                  marginBottom: 8,
                }}
              >
                Recommended
              </span>
              <Text fz={16} fw={600} lh={1.4} c="#ffffff" style={{ margin: 0 }}>
                Sync with Turso
              </Text>
              <Text fz={13} lh={1.5} c="#c9c9c9" style={{ marginTop: 4 }}>
                Backed up automatically. Works on your phone and computer.
              </Text>
            </span>
            <Chevron />
          </UnstyledButton>
        </Stack>
      </Stack>,
      completed ? (
        <BottomBar
          onBack={() => router.push("/schedule/templates", { transitionTypes: ["nav-back"] })}
        >
          <span />
        </BottomBar>
      ) : (
        <span />
      ),
    );
  }

  if (view === "local") {
    return shell(
      "On this device",
      <Stack gap={24}>
        <Text fz={14} lh={1.55} c="#c9c9c9" style={{ margin: 0 }}>
          Your schedules stay in this browser on this device. Connect Turso any time to back them up
          and sync.
        </Text>
        <DiagnosticsAccordion />
      </Stack>,
      <BottomBar
        onBack={
          !completed
            ? () => setView("choice")
            : () => router.push("/schedule/templates", { transitionTypes: ["nav-back"] })
        }
      >
        <Button
          radius={12}
          variant="outline"
          onClick={() => setView("turso")}
          styles={{ root: { borderColor: "#424242", color: "#ffffff", background: "#000000" } }}
        >
          Set up Turso
        </Button>
        {!completed ? (
          <Button
            radius={12}
            onClick={() => {
              completeSetup();
              router.push("/", { transitionTypes: ["nav-forward"] });
            }}
            styles={{
              root: { background: "#ffffff", color: "#000000", border: "1px solid #424242" },
            }}
          >
            Continue
          </Button>
        ) : null}
      </BottomBar>,
    );
  }

  const handleSave = async () => {
    if (!urlValue.trim()) {
      setMessage("Enter a database URL first.");
      return;
    }
    setUrl(urlValue);
    setToken(tokenValue);
    const wasCompleted = completed;
    setCredentials(urlValue.trim(), tokenValue.trim(), remember);
    credentialsChanged();
    setBusyAction("save");
    setMessage(null);
    try {
      const started = await startSyncLoop();
      const synced = started.ok ? await syncNow() : started;
      if (synced.ok) {
        markSetupCompleted();
        setMessage("Connected. Sync is on.");
        if (!wasCompleted) router.push("/", { transitionTypes: ["nav-forward"] });
      } else {
        setMessage(
          `Could not connect (${synced.error ?? "unknown error"}). Saved locally — sync will retry.`,
        );
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleDisconnect = () => {
    clearCredentials();
    credentialsChanged();
    setSavedOnce(null);
    setUrl("");
    setToken("");
    setMessage("Disconnected. Data stays in the local database on this device.");
  };

  const handleSyncNow = async () => {
    setBusyAction("sync");
    setMessage(null);
    try {
      const result = await syncNow();
      setMessage(result.ok ? "Sync done." : `Sync failed: ${result.error ?? "unknown error"}`);
    } finally {
      setBusyAction(null);
    }
  };

  const diagnostics = getDiagnostics();
  const hostLabel = diagnostics.urlHost ?? "Turso";
  const statusText = snapshot.error
    ? snapshot.configured
      ? "Could not connect — check the URL and token, then try again."
      : snapshot.error
    : snapshot.configured
      ? snapshot.status === "syncing"
        ? `Syncing with ${hostLabel}…`
        : snapshot.pendingOps === null
          ? `Connected to ${hostLabel}`
          : snapshot.pendingOps > 0
            ? `Connected to ${hostLabel} · ${snapshot.pendingOps} pending`
            : `Connected to ${hostLabel} · Synced`
      : null;

  return shell(
    "Database & sync",
    <Stack gap={20}>
      {statusText ? (
        <Text fz={14} lh={1.55} c={snapshot.error ? "#f03e3e" : "#c9c9c9"} style={{ margin: 0 }}>
          {statusText}
        </Text>
      ) : null}
      <Stack gap={24}>
        <Stack gap={8}>
          <TextInput
            label="Database URL"
            placeholder="libsql://your-db.user.turso.io"
            value={urlValue}
            onChange={(e) => setUrl(e.currentTarget.value)}
            radius={12}
            styles={inputStyles}
          />
        </Stack>
        <Stack gap={8}>
          <PasswordInput
            label="Auth token"
            placeholder="Paste Turso auth token"
            value={tokenValue}
            onChange={(e) => setToken(e.currentTarget.value)}
            radius={12}
            styles={inputStyles}
          />
        </Stack>
        <Checkbox
          label="Remember on this device"
          checked={remember}
          onChange={(e) => setRemember(e.currentTarget.checked)}
          color="#ffffff"
          styles={{ label: { color: "#c9c9c9", fontSize: 14 } }}
        />
        <Text fz={13} lh={1.55} c="#f03e3e" style={{ margin: 0 }}>
          The token is stored on this device. Anyone with access to this browser profile can read it
          — use a scoped token.
        </Text>
      </Stack>
      <Stack gap={0}>
        <SyncHealthAccordion />
        <DiagnosticsAccordion />
      </Stack>
      {message ? (
        <Text fz={14} lh={1.55} c="#ffffff" className="message-enter" style={{ margin: 0 }}>
          {message}
        </Text>
      ) : null}
    </Stack>,
    <BottomBar
      onBack={() =>
        tursoFrom === "local" && completed
          ? setViewOverride("local")
          : !completed
            ? setViewOverride("choice")
            : router.push("/schedule/templates", { transitionTypes: ["nav-back"] })
      }
    >
      <Button
        key="turso-disconnect"
        radius={12}
        variant="subtle"
        color="#f03e3e"
        onClick={(event) => {
          event.currentTarget.blur();
          handleDisconnect();
        }}
        disabled={busy}
        px={10}
        style={{ flex: "none" }}
      >
        Disconnect
      </Button>
      <Button
        key="turso-sync"
        variant="outline"
        aria-busy={busyAction === "sync" || undefined}
        onClick={() => void handleSyncNow()}
        disabled={busy || !snapshot.configured}
        px={10}
        style={{ flex: "none" }}
        styles={{ root: { borderColor: "#424242", color: "#ffffff", background: "#000000" } }}
      >
        {busyAction === "sync" ? (
          <Loader size={14} color="#ffffff" aria-hidden style={{ marginRight: 6 }} />
        ) : null}
        Sync now
      </Button>
      <Button
        key="turso-save"
        aria-busy={busyAction === "save" || undefined}
        onClick={() => void handleSave()}
        disabled={busy}
        px={12}
        style={{ flex: "none" }}
        styles={{ root: { background: "#ffffff", color: "#000000", border: "1px solid #424242" } }}
      >
        {busyAction === "save" ? (
          <Loader size={14} color="#000000" aria-hidden style={{ marginRight: 6 }} />
        ) : null}
        Save
      </Button>
    </BottomBar>,
  );
}

export default function DatabasePage() {
  return (
    <Suspense fallback={<LoadingScreen label="Loading database setup" />}>
      <DatabaseScreen />
    </Suspense>
  );
}
