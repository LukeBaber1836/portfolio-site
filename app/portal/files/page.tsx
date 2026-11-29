import { FilesPanel } from "@/components/portal/FilesPanel";
import { FilesWorkspace } from "@/components/portal/FilesWorkspace";
import { PageHeader } from "@/components/shared/PageHeader";
import { requireClient } from "@/lib/auth/guards";
import { portalFileProjects, portalUploadProjects } from "@/lib/dal/portal";
import { env } from "@/lib/env";
import { isStorageEnabled } from "@/lib/storage/filebrowser";

export const metadata = { title: "Files" };

export default async function PortalFilesPage({ searchParams }: { searchParams: Promise<{ project?: string }> }) {
  const { client } = await requireClient();
  const uploadsEnabled = isStorageEnabled();
  const [params, uploadProjects, fileProjects] = await Promise.all([
    searchParams,
    uploadsEnabled ? portalUploadProjects() : [],
    uploadsEnabled ? portalFileProjects() : [],
  ]);

  // Deep-link straight to the client's folder when one is configured (FileBrowser returns there after login).
  const path = client.storagePath?.replace(/^\/+|\/+$/g, "");
  const storageUrl = path ? `${env.STORAGE_URL}/files/${path.split("/").map(encodeURIComponent).join("/")}/` : env.STORAGE_URL;
  const host = new URL(env.STORAGE_URL).host;

  return (
    <>
      <PageHeader title="Files" description="Send me pictures, videos, and documents for your projects." />
      {uploadsEnabled ? (
        <FilesWorkspace uploadProjects={uploadProjects} fileProjects={fileProjects} initialProjectId={params.project} />
      ) : (
        <FilesPanel storageUrl={storageUrl} username={client.storageUsername} host={host} />
      )}
    </>
  );
}
