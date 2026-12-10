export type BackupExportOutcome =
  | { ok: true; mode: 'downloaded' | 'shared' | 'copied'; message: string }
  | { ok: false; mode: 'manual'; message: string };

export function isMobileOrWebViewEnvironment(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isCapacitor =
    typeof window !== 'undefined' &&
    Boolean((window as unknown as { Capacitor?: unknown }).Capacitor);
  const isAndroidWebView = /\bwv\b|Android/i.test(ua);
  const isIos = /iPhone|iPad|iPod/i.test(ua);
  return isCapacitor || isAndroidWebView || isIos;
}

export async function copyTextReliable(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy execCommand copy for Android WebViews
  }

  try {
    if (typeof document === 'undefined') return false;
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const copied = document.execCommand('copy');
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}

export async function exportBackupReliable(
  json: string,
  filename: string
): Promise<BackupExportOutcome> {
  const mobileEnv = isMobileOrWebViewEnvironment();

  if (mobileEnv && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const file = new File([json], filename, { type: 'application/json' });
      const navWithCanShare = navigator as Navigator & {
        canShare?: (data: ShareData) => boolean;
      };
      if (typeof navWithCanShare.canShare === 'function' && navWithCanShare.canShare({ files: [file] })) {
        await navigator.share({ title: 'La Comanda Backup', files: [file] });
        return { ok: true, mode: 'shared', message: 'Backup shared!' };
      }
      await navigator.share({ title: 'La Comanda Backup', text: json });
      return { ok: true, mode: 'shared', message: 'Backup shared!' };
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') {
        return { ok: false, mode: 'manual', message: 'Share cancelled — copy code below instead.' };
      }
      // Fall through to clipboard copy
    }
  }

  if (mobileEnv) {
    const copied = await copyTextReliable(json);
    if (copied) {
      return { ok: true, mode: 'copied', message: 'Save code copied to clipboard!' };
    }
    return { ok: false, mode: 'manual', message: 'Copy your save code below.' };
  }

  try {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return { ok: true, mode: 'downloaded', message: 'Backup downloaded!' };
  } catch {
    const copied = await copyTextReliable(json);
    if (copied) {
      return { ok: true, mode: 'copied', message: 'Save code copied to clipboard!' };
    }
    return { ok: false, mode: 'manual', message: 'Copy your save code below.' };
  }
}
