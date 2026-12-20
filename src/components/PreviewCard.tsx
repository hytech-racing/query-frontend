import { useState } from "react";
import EditInfo from "@/components/EditInfo";
import DeleteData from "@/components/DeleteData";
//import MatFileUpload from "./MatFileUpload";
// used for uploading mat and h5 files
import {
  Text,
  Button,
  Grid,
  Menu,
  rem,
  ScrollArea,
  Notification,
  CopyButton,
  Stack,
  CloseButton,
} from "@mantine/core";
import {
  IconDownload,
  IconChevronDown,
  IconFile,
  IconExternalLink,
} from "@tabler/icons-react";
import { notifications } from "@mantine/notifications";
import { selectionCount, type Selection } from "@/selection";

import "@/css/PreviewCard.css";

// Has multiple components in this file
// 1. Preview Card component (rectangular section at the bottom of roots/files page)
// 2. Data Div component -- goes in Preview card component
// 3. Data Div Header component -- goes in Preview card component
// 4. Download Button component (param : list of files | able to download multiple files)
// 5. Schema Table component in Preview card

interface PreviewCardProps {
  selection: Selection;
  selectedRecords: MCAPFileInformation[];
  onClearSelection: () => void;
  onDeleted: (ids: readonly string[]) => void;
}

const origin = window.location.origin;

function PreviewCard({
  selection,
  selectedRecords,
  onClearSelection,
  onDeleted,
}: PreviewCardProps) {
  const selectedData = selectedRecords[0];

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const count = selectionCount(selection);
  if (count === 0) {
    return null;
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const getFileNameWithoutExtension = (fileNameWithExtension: string) => {
    const lastDotIndex = fileNameWithExtension.lastIndexOf(".");
    return lastDotIndex !== -1
      ? fileNameWithExtension.slice(0, lastDotIndex)
      : fileNameWithExtension;
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    });
  };

  if (selection.kind === "multi") {
    const hasH5 = selectedRecords.some(
      (record) => (record.mat_files?.length ?? 0) > 0,
    );

    return (
      <div className="preview-container">
        <CloseButton
          style={{ position: "absolute", top: 0 }}
          size="md"
          onClick={onClearSelection}
        />
        <Stack gap="xs" p="md" pt="lg">
          <Text fw={700} ml={3}>
            {count} files selected
          </Text>
          <ScrollArea h={160} type="auto" ml={3}>
            {selectedRecords.map((record) => (
              <Text key={record.id} size="sm">
                {record.mcap_files?.[0]?.file_name}
              </Text>
            ))}
          </ScrollArea>
          <div>
            <DeleteData files={selectedRecords} onDeleted={onDeleted} />
            <Button
              variant="filled"
              size="xs"
              leftSection={<IconDownload size={20} />}
              onClick={() => downloadRecords(selectedRecords, "MCAP")}
            >
              Download {count} MCAP files
            </Button>
            <Button
              variant="filled"
              size="xs"
              leftSection={<IconDownload size={20} />}
              disabled={!hasH5}
              c={!hasH5 ? "red" : undefined}
              onClick={() => downloadRecords(selectedRecords, "H5")}
            >
              Download {count} MAT/H5 files
            </Button>
          </div>
        </Stack>
      </div>
    );
  }

  if (!selectedData) {
    return null;
  }

  const latImageUrl =
    selectedData?.content_files?.vn_lat_lon_plot?.[0]?.signed_url ??
    "https://camo.githubusercontent.com/25de56138803873d9ea83567c55b9a022ad86d0acb53bb7c733bb038583e2279/68747470733a2f2f6d69726f2e6d656469756d2e636f6d2f76322f726573697a653a6669743a3430302f312a7241676c6b664c4c316676384a6363697a4a33572d512e706e67";
  const velImageUrl =
    selectedData?.content_files?.vn_time_vel_plot?.[0]?.signed_url ??
    "https://camo.githubusercontent.com/25de56138803873d9ea83567c55b9a022ad86d0acb53bb7c733bb038583e2279/68747470733a2f2f6d69726f2e6d656469756d2e636f6d2f76322f726573697a653a6669743a3430302f312a7241676c6b664c4c316676384a6363697a4a33572d512e706e67";

  return (
    <div className="preview-container">
      <CloseButton
        style={{ position: "absolute", top: 0 }}
        size="md"
        onClick={onClearSelection}
      />
      <Grid>
        <Grid.Col span={3} h={260} className="image-column">
          <img src={latImageUrl} alt="Preview" className="preview-image" />
        </Grid.Col>
        <Grid.Col span={3} h={260} className="image-column">
          <img src={velImageUrl} alt="Preview" className="preview-image" />
        </Grid.Col>
        <Grid.Col span={6} h={260}>
          <ScrollArea scrollbars="y" h={260} pb={20}>
            <PreviewDataDivHeader
              name={getFileNameWithoutExtension(
                selectedData.mcap_files[0].file_name,
              )}
              val={""}
            />
            {success && (
              <Notification
                color="green"
                onClose={() => setSuccess(null)}
                style={{ marginTop: 10 }}
              >
                {success}
              </Notification>
            )}
            {error && (
              <Notification
                color="red"
                onClose={() => setError(null)}
                style={{ marginTop: 10 }}
              >
                {error}
              </Notification>
            )}
            <PreviewDataDiv
              name={"Car Model"}
              val={selectedData.car_model ?? "NA"}
            />
            <PreviewDataDiv name={"Time"} val={formatTime(selectedData.date)} />
            <PreviewDataDiv name={"Date"} val={formatDate(selectedData.date)} />
            <PreviewDataDiv name={"Location"} val={selectedData.location} />
            <PreviewDataDiv
              name={"Event Type"}
              val={selectedData.event_type ?? null}
            />
            <PreviewDataDiv name={"Notes"} val={selectedData.notes ?? null} />
            <PreviewDataDiv name={"Location"} val={selectedData.location} />
            <div>
              <DeleteData files={selectedRecords} onDeleted={onDeleted} />
              <CopyButton
                value={`${origin}${import.meta.env.BASE_URL}?id=${selectedData.id}`}
              >
                {({ copied, copy }) => (
                  <Button
                    color={copied ? "green" : "#B3A369"}
                    onClick={copy}
                    size="compact-md"
                  >
                    {copied ? "Copied" : "Copy URL"}
                  </Button>
                )}
              </CopyButton>
              <EditInfo selectedData={selectedData} />
              {selectedData.mcap_files.map((item) => (
                <DownloadButton
                  buttonText="MCAP"
                  fileKind="MCAP"
                  signedUrl={item.signed_url ?? null}
                  id={selectedData.id}
                />
              ))}
              {selectedData.mat_files?.map((item) => (
                <DownloadButton
                  buttonText={(
                    item.file_name.split(".").pop() || ""
                  ).toUpperCase()}
                  fileKind="H5"
                  signedUrl={item.signed_url}
                  id={selectedData.id}
                />
              )) ?? (
                <Button {...downloadButtonProps(true)}>
                  H5 File Unavailable
                </Button>
              )}
              {/*<MatFileUpload fileName={getFileNameWithoutExtension(selectedData.mcap_files[0].file_name)} uniqueID={selectedData.id} uploadUrl={""}/>*/}
              {/* Will be available once route is ready */}
            </div>
          </ScrollArea>
        </Grid.Col>
      </Grid>
    </div>
  );
}
export default PreviewCard;

interface PreviewDataDivProps {
  name: string;
  val: string | null;
}

export function PreviewDataDiv({ name, val }: PreviewDataDivProps) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start" }}>
      <Text size="xs" fw={700}>
        {name}:{" "}
      </Text>
      <span style={{ marginLeft: "5px" }} />
      <Text size="xs" fw={400}>
        {val}
      </Text>
    </div>
  );
}

export function PreviewDataDivHeader({ name, val }: PreviewDataDivProps) {
  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      <Text size="m" fw={700}>
        {name}:{" "}
      </Text>
      <span style={{ marginLeft: "5px" }} />
      <Text size="m" fw={400}>
        {val}
      </Text>
    </div>
  );
}

interface DownloadButtonProps {
  buttonText: string;
  fileKind: "MCAP" | "H5";
  signedUrl: string | null;
  id: string;
}

function downloadButtonProps(disabled: boolean) {
  return {
    variant: "filled",
    size: "xs",
    rightSection: <IconChevronDown size={20} />,
    leftSection: <IconDownload size={20} />,
    disabled: disabled,
    c: disabled ? "red" : undefined,
  };
}

async function getSignedUrl(id: string, fileKind: "MCAP" | "H5") {
  const res = await fetch(`${import.meta.env.VITE_API_URL}/mcaps/${id}`, {
    credentials: "include",
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch: ${res.status} ${res.statusText}`);
  }

  const json = await res.json();

  if (fileKind == "H5") {
    return json.data?.[0]?.mat_files?.[0]?.signed_url ?? null;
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
  fileKind: "MCAP" | "H5",
) {
  const urls = await Promise.allSettled(
    records.map((record) => getSignedUrl(record.id, fileKind)),
  );

  let downloaded = 0;
  const skipped = 0;
  let failed = 0;
  for (const urlRes of urls) {
    if (urlRes.status === "fulfilled" && urlRes.value != null) {
      triggerDownload(urlRes.value);
      await new Promise((resolve) => setTimeout(resolve, 500));
      downloaded += 1;
    } else {
      failed += 1;
    }
  }

  notifications.show({
    title: fileKind === "H5" ? "H5 Download" : "MCAP Download",
    message: `${downloaded} downloaded, ${skipped} skipped, ${failed} failed.`,
    color: failed > 0 ? "red" : "green",
  });
}

function DownloadButton({
  // add id parameter to pass into API call (use /id call on backend)
  buttonText,
  fileKind,
  id,
}: DownloadButtonProps) {
  return (
    <Menu
      transitionProps={{ transition: "pop-top-right" }}
      position="top-end"
      width={150}
      withinPortal
    >
      <Menu.Target>
        <Button {...downloadButtonProps(false)}>{buttonText}</Button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item
          style={{
            fontSize: "10px",
          }}
          leftSection={
            <IconFile
              style={{ width: rem(16), height: rem(16) }}
              stroke={1.5}
            />
          }
          onClick={async () => {
            // make a call to server to get new sign url
            try {
              const signedUrl = await getSignedUrl(id, fileKind);
              if (signedUrl) {
                window.open(signedUrl, "_blank"); // triggers download in new tab
              } else {
                console.error("No signed URL available for this MCAP file");
              }
            } catch (err) {
              console.error("Download error:", err);
            }
          }}
        >
          Download File
        </Menu.Item>
        {fileKind === "MCAP" && (
          <Menu.Item
            style={{
              fontSize: "10px",
            }}
            leftSection={
              <IconExternalLink
                style={{ width: rem(16), height: rem(16) }}
                stroke={1.5}
              />
            }
            onClick={async () => {
              const signedFileUrl = await getSignedUrl(id, fileKind);
              if (!signedFileUrl) {
                console.error("No signed URL available for this MCAP file");
                return;
              }
              const url = new URL("https://app.foxglove.dev/view");
              url.searchParams.append("ds", "remote-file");
              // Foxglove expects a JSON-compliant url, so we use JSON.parse to ensure it is
              url.searchParams.append(
                "ds.url",
                JSON.parse(`"${signedFileUrl}"`),
              );
              window.open(url.toString(), "_blank");
            }}
          >
            Open in Foxglove
          </Menu.Item>
        )}
      </Menu.Dropdown>
    </Menu>
  );
}
