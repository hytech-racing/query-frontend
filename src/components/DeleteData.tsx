import { Button } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useState } from "react";

/**
 * Delete button in the preview card. Sends one DELETE per selected file and
 * reports a single outcome notification.
 */
interface DeleteDataProps {
  files: readonly MCAPFileInformation[];
  onDeleted: (ids: readonly string[]) => void;
}

function DeleteData({ files, onDeleted }: DeleteDataProps) {
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    if (files.length === 0) return;
    setLoading(true);
    try {
      const results = await Promise.allSettled(
        files.map(async (file) => {
          const response = await fetch(
            `${import.meta.env.VITE_API_URL}/mcaps/${file.id}`,
            {
              method: "DELETE",
              credentials: "include",
            },
          );
          if (!response.ok) {
            if (response.status === 401) {
              throw new Error("You must be logged in to delete files.");
            }
            throw new Error(
              `Invalid status: ${response.status}. Error Msg: ${await response.text()}`,
            );
          }
          return file.id;
        }),
      );

      const successfulIds: string[] = [];
      let failureDetail: string | undefined;
      for (const result of results) {
        if (result.status === "fulfilled") {
          successfulIds.push(result.value);
        } else {
          console.error("Error sending Delete request:", result.reason);
          failureDetail ??=
            result.reason instanceof Error
              ? result.reason.message
              : String(result.reason);
        }
      }

      if (successfulIds.length > 0) {
        onDeleted(successfulIds);
      }

      const failedCount = results.length - successfulIds.length;
      if (failedCount === 0) {
        notifications.show({
          title: "File Deletion Success",
          message:
            successfulIds.length === 1
              ? `Deleted ${files[0]?.mcap_files?.[0]?.file_name}`
              : `Deleted ${successfulIds.length} files`,
          color: "green",
        });
      } else {
        notifications.show({
          title: "File Deletion Failed",
          message: `Failed to delete ${failedCount} of ${results.length} file${
            results.length === 1 ? "" : "s"
          }.${failureDetail ? ` ${failureDetail}` : ""}`,
          color: "red",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      loading={loading}
      loaderProps={{ type: "dots" }}
      size="compact-md"
      color="red"
      onClick={handleDelete}
    >
      {files.length === 1 ? "Delete" : `Delete ${files.length} files`}
    </Button>
  );
}

export default DeleteData;
