import { useEffect, useState } from "react";
import {
  ActionIcon,
  Alert,
  Button,
  Group,
  Loader,
  Modal,
  Stack,
  Table,
  Text,
  Textarea,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconDownload, IconEdit } from "@tabler/icons-react";

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "loaded"; configs: FoxgloveConfig[] };

async function triggerDownload(filename: string, url: string) {
// Explicitly set the MIME type to application/json
  const resp = await fetch(url);
  const blob = new Blob([await resp.text()], { type: 'application/json' });
  const blobUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = blobUrl;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

export default function FoxgloveConfigs() {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [editing, setEditing] = useState<{
    id: string;
    description: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  const saveDescription = async () => {
    console.log("EDITING: " + editing);
    if (!editing) return;

    setSaving(true);
    try {
      const searchParams = new URLSearchParams({ value: editing.description });
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/foxgloveConfigs/${editing.id}/description?` + searchParams,
        {
          method: "POST",
          credentials: "include"
        },
      );
      if (!response.ok) {
        throw new Error(`status ${response.status}`);
      }

      const { id: id, description } = editing;
      setState((prev) =>
        prev.status === "loaded"
          ? {
              status: "loaded",
              configs: prev.configs.map((config) =>
                config._id === id ? { ...config, description } : config,
              ),
            }
          : prev,
      );
      setEditing(null);
      notifications.show({
        title: "Description updated",
        message: "The Foxglove config description was saved.",
        color: "green",
      });
    } catch (error) {
      console.error("Failed to update Foxglove config description:", error);
      notifications.show({
        title: "Couldn't update description",
        message: "The description could not be saved. Try again.",
        color: "red",
      });
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();

    const loadConfigs = async () => {
      try {
        const response = await fetch(
          `${import.meta.env.VITE_API_URL}/api/v2/foxgloveConfigs`,
          { credentials: "include", signal: controller.signal },
        );
        if (!response.ok) {
          throw new Error(`status ${response.status}`);
        }

        const body = await response.json();
        const raw = Array.isArray(body) ? body : body?.data;
        const configs: FoxgloveConfig[] = Array.isArray(raw) ? raw : [];
        setState({ status: "loaded", configs });
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Failed to load Foxglove configs:", error);
        setState({
          status: "error",
          message: "Failed to load Foxglove configs.",
        });
      }
    };

    loadConfigs();
    return () => controller.abort();
  }, []);

  return (
    <div
      style={{
        flex: 1,
        minHeight: 0,
        overflowY: "auto",
        padding: 24,
      }}
    >
      {state.status === "loading" ? (
        <Stack align="center" justify="center" h="100%">
          <Loader />
        </Stack>
      ) : state.status === "error" ? (
        <Alert color="red" title="Error">
          {state.message}
        </Alert>
      ) : state.configs.length === 0 ? (
        <Text c="dimmed">No Foxglove configs found.</Text>
      ) : (
        <Table.ScrollContainer minWidth={600}>
          <Table stickyHeader highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>File Name</Table.Th>
                <Table.Th>Description</Table.Th>
                <Table.Th>Download</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {state.configs.map((config) => (
                <Table.Tr key={config._id}>
                  <Table.Td>{config.file?.file_name}</Table.Td>
                  <Table.Td>
                    <Group justify="space-between" gap="xs" wrap="nowrap">
                      <Text c={config.description ? undefined : "dimmed"}>
                        {config.description || "No description"}
                      </Text>
                      <ActionIcon
                        variant="subtle"
                        aria-label={`Edit description for ${config.file?.file_name}`}
                        onClick={() =>
                          setEditing({
                            id: config._id,
                            description: config.description ?? "",
                          })
                        }
                      >
                        <IconEdit size={16} />
                      </ActionIcon>
                    </Group>
                  </Table.Td>
                  <Table.Td>
                    <Button
                      size="xs"
                      leftSection={<IconDownload size={16} />}
                      disabled={!config.file?.signed_url}
                      onClick={() => triggerDownload(config.file.file_name, config.file.signed_url)}
                    >
                      Download
                    </Button>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      )}

      <Modal
        opened={editing !== null}
        onClose={() => {
          if (!saving) setEditing(null);
        }}
        title="Edit Description"
        centered
      >
        <Stack gap="sm">
          <Textarea
            label="Description"
            value={editing?.description ?? ""}
            onChange={(event) =>
              setEditing((prev) =>
                prev
                  ? { ...prev, description: event.currentTarget.value }
                  : prev,
              )
            }
            autosize
            minRows={3}
          />
          <Group justify="flex-end">
            <Button
              variant="default"
              disabled={saving}
              onClick={() => setEditing(null)}
            >
              Cancel
            </Button>
            <Button
              loading={saving}
              loaderProps={{ type: "dots" }}
              onClick={saveDescription}
            >
              Save
            </Button>
          </Group>
        </Stack>
      </Modal>
    </div>
  );
}
