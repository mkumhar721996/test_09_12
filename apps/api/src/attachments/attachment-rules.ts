export const MB = 1_048_576;
export const MAX_FILE_BYTES = 10 * MB;
export const MAX_DEFECT_BYTES = 50 * MB;
export const MAX_FILES_PER_DEFECT = 5;
export const ALLOWED_EXTENSIONS = [
  'png',
  'jpg',
  'jpeg',
  'gif',
  'webp',
  'log',
  'txt',
  'pdf',
  'doc',
  'docx',
  'xls',
  'xlsx',
] as const;

export type RejectReason = 'type' | 'size' | 'quota';

export interface UploadCandidate {
  name: string;
  size: number;
}

export interface UploadRejection {
  index: number;
  reason: RejectReason;
  message: string;
}

export interface UploadEvaluation {
  accepted: number[];
  rejected: UploadRejection[];
}

function formatMb(bytes: number): string {
  return `${Math.round((bytes / MB) * 10) / 10} MB`;
}

function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot < 0 ? '' : name.slice(dot + 1).toLowerCase();
}

/** Judge each file in upload order; a refused file never blocks the others or adds to the total. */
export function evaluateUpload(files: UploadCandidate[], usedBytes: number): UploadEvaluation {
  const accepted: number[] = [];
  const rejected: UploadRejection[] = [];
  let total = usedBytes;

  files.forEach((file, index) => {
    if (!(ALLOWED_EXTENSIONS as readonly string[]).includes(extensionOf(file.name))) {
      rejected.push({
        index,
        reason: 'type',
        message: 'The file type is not allowed. Attach an image, PDF, Word, Excel or text file.',
      });
    } else if (file.size === 0) {
      rejected.push({ index, reason: 'size', message: 'The file is empty. Attach a file with content.' });
    } else if (file.size > MAX_FILE_BYTES) {
      rejected.push({ index, reason: 'size', message: 'It exceeds the 10 MB per-file limit.' });
    } else if (total + file.size > MAX_DEFECT_BYTES) {
      rejected.push({
        index,
        reason: 'quota',
        message: `It exceeds the 50 MB per-defect limit. This defect has ${formatMb(MAX_DEFECT_BYTES - total)} left.`,
      });
    } else {
      total += file.size;
      accepted.push(index);
    }
  });

  return { accepted, rejected };
}
