import { useState, useCallback } from "react";
import { supabase, USE_MOCK } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import { toast } from "sonner";

export type StorageBucket = "invoices" | "contracts" | "documents" | "avatars";

interface UploadState {
  uploading: boolean;
  progress: number;
  url: string | null;
  error: string | null;
}

/**
 * useUpload — upload a file to a Supabase Storage bucket.
 * Returns the public/signed URL on success.
 */
export function useUpload(bucket: StorageBucket) {
  const [state, setState] = useState<UploadState>({
    uploading: false, progress: 0, url: null, error: null,
  });

  const upload = useCallback(async (file: File, path?: string): Promise<string | null> => {
    if (USE_MOCK) {
      // Simulate upload in mock mode
      setState({ uploading: true, progress: 0, url: null, error: null });
      await new Promise((r) => setTimeout(r, 1200));
      const mockUrl = `https://mock-storage.supabase.co/${bucket}/${file.name}`;
      setState({ uploading: false, progress: 100, url: mockUrl, error: null });
      toast.success(`${file.name} uploaded (mock)`);
      return mockUrl;
    }

    setState({ uploading: true, progress: 0, url: null, error: null });

    try {
      const userId = useAuthStore.getState().user?.id ?? "anon";
      const ext = file.name.split(".").pop();
      const filePath = path ?? `${userId}/${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(filePath, file, { upsert: false });

      if (uploadError) throw new Error(uploadError.message);

      setState((s) => ({ ...s, progress: 80 }));

      // Get URL
      let publicUrl: string;
      if (bucket === "avatars") {
        const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
        publicUrl = data.publicUrl;
      } else {
        const { data, error: signErr } = await supabase.storage
          .from(bucket)
          .createSignedUrl(filePath, 60 * 60 * 24 * 7); // 7 days
        if (signErr) throw new Error(signErr.message);
        publicUrl = data.signedUrl;
      }

      setState({ uploading: false, progress: 100, url: publicUrl, error: null });
      toast.success(`${file.name} uploaded successfully`);
      return publicUrl;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed";
      setState({ uploading: false, progress: 0, url: null, error: msg });
      toast.error(msg);
      return null;
    }
  }, [bucket]);

  const reset = useCallback(() => {
    setState({ uploading: false, progress: 0, url: null, error: null });
  }, []);

  return { ...state, upload, reset };
}

/**
 * useFileList — list files in a storage bucket folder.
 */
export function useFileList(bucket: StorageBucket, folder?: string) {
  const [files, setFiles] = useState<{ name: string; url: string; size: number }[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (USE_MOCK) {
      setFiles([
        { name: "INV-2025-1001.pdf", url: "#", size: 48320 },
        { name: "Contract-Hartwell.pdf", url: "#", size: 125440 },
      ]);
      return;
    }

    setLoading(true);
    const { data } = await supabase.storage.from(bucket).list(folder ?? "", { limit: 100 });
    const withUrls = await Promise.all(
      (data ?? []).map(async (file) => {
        const path = folder ? `${folder}/${file.name}` : file.name;
        const { data: signed } = await supabase.storage.from(bucket).createSignedUrl(path, 3600);
        return { name: file.name, url: signed?.signedUrl ?? "#", size: file.metadata?.size ?? 0 };
      })
    );
    setFiles(withUrls);
    setLoading(false);
  }, [bucket, folder]);

  return { files, loading, refresh };
}

/**
 * useDeleteFile — delete a file from storage.
 */
export function useDeleteFile(bucket: StorageBucket) {
  const [deleting, setDeleting] = useState(false);

  const deleteFile = useCallback(async (path: string): Promise<boolean> => {
    if (USE_MOCK) {
      toast.success("File deleted (mock)");
      return true;
    }
    setDeleting(true);
    const { error } = await supabase.storage.from(bucket).remove([path]);
    setDeleting(false);
    if (error) { toast.error(error.message); return false; }
    toast.success("File deleted");
    return true;
  }, [bucket]);

  return { deleting, deleteFile };
}
