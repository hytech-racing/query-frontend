import EditInfo from "@/components/EditInfo";
import DeleteData from "@/components/DeleteData";
import {
  Badge,
  Box,
  Button,
  CloseButton,
  CopyButton,
  Group,
  ScrollArea,
  Stack,
  Text,
  Title,
  Tooltip,
} from "@mantine/core";
import {
  IconCheck,
  IconCopy,
  IconDownload,
  IconExternalLink,
  IconPhotoOff,
} from "@tabler/icons-react";
import { notifications } from "@mantine/notifications";
import { selectionCount, type Selection } from "@/selection";

import "@/css/PreviewCard.css";
import { formatDate, formatDuration } from "@/utils";
import { useEffect, useState } from "react";

type FileKind = "MCAP" | "H5_OR_MAT";

interface PreviewCardProps {
  selection: Selection;
  selectedRecords: MCAPFileInformation[];
  onClearSelection: () => void;
  onDeleted: (ids: readonly string[]) => void;
}

function getFileNameWithoutExtension(name: string) {
  const i = name.lastIndexOf(".");
  return i !== -1 ? name.slice(0, i) : name;
}

function hasMatFiles(record: MCAPFileInformation) {
  return (record.mat_files?.length ?? 0) > 0;
}

async function getSignedUrl(id: string, fileKind: FileKind, fileIndex = 0): Promise<string | null> {
  const res = await fetch(`${import.meta.env.VITE_API_URL}/mcaps/${id}`, {
    credentials: "include",
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch: ${res.status} ${res.statusText}`);
  }
  const json = await res.json();
  if (fileKind === "H5_OR_MAT") {
    return json.data?.[0]?.mat_files?.[fileIndex]?.signed_url ?? null;
  }
  return json.data?.[0]?.mcap_files?.[0]?.signed_url ?? null;
}

function triggerDownload(url: string) {
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "";
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

async function downloadRecords(
  records: readonly MCAPFileInformation[],
  fileKind: FileKind,
) {
  // Records with no MAT/H5 file are skipped rather than counted as failures.
  const eligible =
    fileKind === "H5_OR_MAT" ? records.filter(hasMatFiles) : [...records];
  const skipped = records.length - eligible.length;

  const urls = await Promise.allSettled(
    eligible.map((record) => getSignedUrl(record.id, fileKind)),
  );

  let downloaded = 0;
  let failed = 0;
  for (const urlRes of urls) {
    if (urlRes.status === "fulfilled" && urlRes.value != null) {
      triggerDownload(urlRes.value);
      // Browsers drop rapid-fire downloads, so space them out.
      await new Promise((resolve) => setTimeout(resolve, 500));
      downloaded += 1;
    } else {
      failed += 1;
    }
  }

  const parts = [`${downloaded} downloaded`];
  if (skipped > 0) parts.push(`${skipped} had no file`);
  if (failed > 0) parts.push(`${failed} failed`);

  notifications.show({
    title: fileKind === "H5_OR_MAT" ? "MAT/H5 download" : "MCAP download",
    message: parts.join(", ") + ".",
    color: failed > 0 ? "red" : "green",
  });
}

async function openInFoxglove(id: string) {
  try {
    const signedFileUrl = await getSignedUrl(id, "MCAP");
    if (!signedFileUrl) {
      notifications.show({
        title: "Can't open in Foxglove",
        message: "This record has no MCAP file.",
        color: "red",
      });
      return;
    }
    const url = new URL("https://app.foxglove.dev/view");
    url.searchParams.append("ds", "remote-file");
    // Foxglove expects a JSON-compliant url; fall back to the raw value if
    // the string can't be parsed as a JSON string literal.
    let dsUrl = signedFileUrl;
    try {
      dsUrl = JSON.parse(`"${signedFileUrl}"`);
    } catch {
      /* use raw value */
    }
    url.searchParams.append("ds.url", dsUrl);
    window.open(url.toString(), "_blank", "noopener");
  } catch (err) {
    console.error("Foxglove error:", err);
    notifications.show({
      title: "Can't open in Foxglove",
      message: "Couldn't get a download link. Try again.",
      color: "red",
    });
  }
}

function PreviewCard({
  selection,
  selectedRecords,
  onClearSelection,
  onDeleted,
}: PreviewCardProps) {
  const count = selectionCount(selection);
  if (count === 0) return null;

  if (selection.kind === "multi") {
    return (
      <MultiPreview
        records={selectedRecords}
        count={count}
        onClearSelection={onClearSelection}
        onDeleted={onDeleted}
      />
    );
  }

  const selectedData = selectedRecords[0];
  if (!selectedData) return null;

  return (
    <SinglePreview
      data={selectedData}
      onClearSelection={onClearSelection}
      onDeleted={onDeleted}
    />
  );
}
export default PreviewCard;

interface MultiPreviewProps {
  records: MCAPFileInformation[];
  count: number;
  onClearSelection: () => void;
  onDeleted: (ids: readonly string[]) => void;
}

function MultiPreview({
  records,
  count,
  onClearSelection,
  onDeleted,
}: MultiPreviewProps) {
  const matCount = records.filter(hasMatFiles).length;

  return (
    <div className="preview-container">
      <Stack gap="sm">
        <Group justify="space-between" wrap="nowrap">
          <Title order={4}>{count} files selected</Title>
          <CloseButton
            size="md"
            aria-label="Clear selection"
            onClick={onClearSelection}
          />
        </Group>

        <ScrollArea.Autosize mah={140} type="auto">
          <Stack gap={2}>
            {records.map((record) => (
              <Group key={record.id} justify="space-between" wrap="nowrap">
                <Text size="sm" truncate>
                  {record.mcap_files?.[0]?.file_name}
                </Text>
                {!hasMatFiles(record) && (
                  <Badge size="xs" variant="light" color="gray">
                    No MAT/H5
                  </Badge>
                )}
              </Group>
            ))}
          </Stack>
        </ScrollArea.Autosize>

        <Group gap="xs" className="preview-actions">
          <Button
            variant="filled"
            color="indigo.9"
            size="xs"
            leftSection={<IconDownload size={16} />}
            onClick={() => downloadRecords(records, "MCAP")}
          >
            Download {count} MCAP
          </Button>
          <Tooltip
            label="None of the selected files have a MAT/H5 file"
            disabled={matCount > 0}
          >
            <Button
              variant="filled"
              color="orange.9"
              size="xs"
              leftSection={<IconDownload size={16} />}
              disabled={matCount === 0}
              onClick={() => downloadRecords(records, "H5_OR_MAT")}
            >
              Download {matCount} MAT/H5
            </Button>
          </Tooltip>
          <Box ml="auto">
            <DeleteData files={records} onDeleted={onDeleted} />
          </Box>
        </Group>
      </Stack>
    </div>
  );
}

interface SinglePreviewProps {
  data: MCAPFileInformation;
  onClearSelection: () => void;
  onDeleted: (ids: readonly string[]) => void;
}

function SinglePreview({
  data,
  onClearSelection,
  onDeleted,
}: SinglePreviewProps) {
  const [fileSize, setFileSize] = useState<string>("<loading>");
  const plotUrl: string | undefined =
    data.content_files?.vn_lat_lon_plot?.[0]?.signed_url;
  const matFiles = data.mat_files ?? [];

  async function loadFileSize() {
    const resp = await fetch(data.mcap_files[0].signed_url, {
      headers: { Range: "bytes=0-0" },
    });
    const contentRange = resp.headers.get("content-range"); // "bytes 0-0/104857600"
    if (contentRange == null) {
      console.error("Could not load file size");
      return
    }
    const totalBytes = Number(contentRange.split("/")[1]);
    if (totalBytes > 1e9) {
      setFileSize(Math.round(totalBytes / 1e8) / 10 + " GB");
    } else {
      setFileSize(Math.round(totalBytes / 1e5) / 10 + " MB");
    }
  }

  useEffect(() => {
    loadFileSize()
  }, [data]);

  return (
    <div className="preview-container">
      <div className="preview-layout">
        <Stack gap={0}>
          <Text size="sm" fw="bold">Route Plot:</Text>
          <div className="preview-image-frame">
            {plotUrl ? (
              <img src={plotUrl} alt="Route plot" className="preview-image" />
            ) : (
              <Stack align="center" gap={4} c="dimmed">
                <IconPhotoOff size={28} stroke={1.5} />
                <Text size="xs">No route plot</Text>
              </Stack>
            )}
          </div>
        </Stack>
        {/* Details + actions */}
        <div className="preview-body">
          <Group justify="space-between" wrap="nowrap" align="flex-start">
            <Title order={4} className="preview-title" title={data.mcap_files[0].file_name}>
              {getFileNameWithoutExtension(data.mcap_files[0].file_name)}
            </Title>
            <CloseButton
              size="md"
              aria-label="Close preview"
              onClick={onClearSelection}
              my={0}
            />
          </Group>

          <ScrollArea scrollbars="y" className="preview-details" type="auto">
            <div className="meta-grid">
              <MetaItem label="Date" value={formatDate(data.date)} />
              <MetaItem label="Duration" value={formatDuration(data.mcap_files[0].duration_seconds) ?? "<unknown>"} />
              <MetaItem label="Has Auton Data" value={data.has_point_cloud?.toString() ?? "<unknown>"} />
              <MetaItem label="File Size" value={fileSize} />
              <MetaItem label="Drivebrain Git Hash" value={data.git_hash ?? "<unknown>"} />
              <MetaItem label="Notes" value={data.notes} wide />
            </div>
          </ScrollArea>

          <Group gap="xs" className="preview-actions">
            <DownloadButton buttonText="MCAP" fileKind="MCAP" id={data.id} />
            {matFiles.length > 0 ? (
              matFiles.map((item, index) => (
                <DownloadButton
                  key={item.file_name}
                  buttonText={(
                    item.file_name.split(".").pop() || "MAT/H5"
                  ).toUpperCase()}
                  fileKind="H5_OR_MAT"
                  id={data.id}
                  fileIndex={index}
                />
              ))
            ) : (
              <Tooltip label="This recording has no MAT/H5 file">
                <Button
                  size="xs"
                  variant="light"
                  color="gray"
                  leftSection={<IconDownload size={16} />}
                  data-disabled
                  onClick={(e) => e.preventDefault()}
                >
                  No MAT/H5
                </Button>
              </Tooltip>
            )}
            <span className="preview-divider" aria-hidden />
            <Button
              size="xs"
              color="#B3A369"
              leftSection={<IconExternalLink size={16} stroke={1.5} />}
              onClick={() => openInFoxglove(data.id)}
            >
              Open in Foxglove
            </Button>
            <EditInfo selectedData={data} />
            <CopyButton
              value={`${window.location.origin}${import.meta.env.BASE_URL}?id=${data.id}`}
            >
              {({ copied, copy }) => (
                <Button
                  size="xs"
                  color={copied ? "green" : undefined}
                  leftSection={
                    copied ? <IconCheck size={16} /> : <IconCopy size={16} />
                  }
                  onClick={copy}
                >
                  {copied ? "Copied" : "Copy link"}
                </Button>
              )}
            </CopyButton>
            <Box ml="auto">
              <DeleteData files={[data]} onDeleted={onDeleted} />
            </Box>
          </Group>
        </div>
      </div>
    </div>
  );
}

interface MetaItemProps {
  label: string;
  value: string | null | undefined;
  wide?: boolean;
}

function MetaItem({ label, value, wide }: MetaItemProps) {
  const empty = value == null || value === "";
  return (
    <div className={wide ? "meta-item meta-item-wide" : "meta-item"}>
      <Text size="xs" c="dimmed">
        {label}
      </Text>
      {empty ? (
        <Text size="sm" c="dimmed">
          Nothing
        </Text>
      ) : (
        <Text size="sm" fw={500} style={{ whiteSpace: "pre-wrap" }}>
          {value}
        </Text>
      )}
    </div>
  );
}

interface DownloadButtonProps {
  buttonText: string;
  fileKind: FileKind;
  id: string;
  fileIndex?: number;
}

export function DownloadButton({
  buttonText,
  fileKind,
  id,
  fileIndex = 0,
}: DownloadButtonProps) {
  return (
    <Button
      size="xs"
      variant="filled"
      color={fileKind === "MCAP" ? "indigo.9" : "orange.9"}
      leftSection={<IconDownload size={16} />}
      onClick={async () => {
        // Signed URLs expire, so request a fresh one on every click.
        try {
          const signedUrl = await getSignedUrl(id, fileKind, fileIndex);
          if (signedUrl) {
            triggerDownload(signedUrl);
          } else {
            notifications.show({
              title: "Nothing to download",
              message: `No ${buttonText} file is available for this recording.`,
              color: "red",
            });
          }
        } catch (err) {
          console.error("Download error:", err);
          notifications.show({
            title: "Download failed",
            message: "Couldn't get a download link. Try again.",
            color: "red",
          });
        }
      }}
    >
      {buttonText}
    </Button>
  );
}