export interface UploadedImage {
  url: string;
  size: number;
  mimetype: string;
}

export async function uploadImage(file: File): Promise<UploadedImage> {
  const form = new FormData();
  form.append('file', file);

  const token =
    typeof window !== 'undefined' ? localStorage.getItem('flora.token') : null;

  const res = await fetch('/api/uploads/image', {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
    // ВАЖНО: Content-Type НЕ ставим — браузер сам подставит multipart/form-data с boundary
  });

  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const body = await res.json();
      if (body?.message) {
        message = Array.isArray(body.message)
          ? String(body.message[0])
          : String(body.message);
      }
    } catch {
      /* ignore */
    }
    const err = new Error(message) as Error & { status: number };
    err.status = res.status;
    throw err;
  }

  return res.json();
}