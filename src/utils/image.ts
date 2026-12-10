import { ImageManipulator, SaveFormat } from "expo-image-manipulator";

import type { ReportPhotoUpload } from "../types/contract";

export interface PreparedPhoto extends ReportPhotoUpload {
  width?: number;
  height?: number;
  capturedAt: string;
}

export interface PreparePhotoOptions {
  maxDimension?: number;
  compress?: number;
  originalWidth?: number;
  originalHeight?: number;
}

const DEFAULT_MAX_DIMENSION = 1280;
const DEFAULT_COMPRESS = 0.8;

function inferFallbackMimeType(uri: string): {
  type: string;
  extension: string;
} {
  const cleanUri = uri.split("?")[0]?.toLowerCase() ?? "";
  if (cleanUri.endsWith(".png")) {
    return { type: "image/png", extension: "png" };
  }
  if (cleanUri.endsWith(".webp")) {
    return { type: "image/webp", extension: "webp" };
  }
  return { type: "image/jpeg", extension: "jpg" };
}

/**
 * Downscales and compresses a captured or selected breeding-site photo for upload
 * through dengue-backend.
 */
export async function prepareReportPhoto(
  uri: string,
  options: PreparePhotoOptions = {},
): Promise<PreparedPhoto> {
  const maxDimension = options.maxDimension ?? DEFAULT_MAX_DIMENSION;
  const compress = options.compress ?? DEFAULT_COMPRESS;
  const timestamp = Date.now();
  const capturedAt = new Date(timestamp).toISOString();

  try {
    const context = ImageManipulator.manipulate(uri, {
      maxWidth: maxDimension,
      maxHeight: maxDimension,
    });

    const { originalWidth, originalHeight } = options;
    if (originalWidth && originalHeight) {
      if (originalWidth > maxDimension && originalWidth >= originalHeight) {
        context.resize({ width: maxDimension });
      } else if (originalHeight > maxDimension) {
        context.resize({ height: maxDimension });
      }
    }

    const rendered = await context.renderAsync();
    const saved = await rendered.saveAsync({
      compress,
      format: SaveFormat.JPEG,
    });

    return {
      uri: saved.uri,
      name: `report-${timestamp}.jpg`,
      type: "image/jpeg",
      width: saved.width,
      height: saved.height,
      capturedAt,
    };
  } catch {
    const fallback = inferFallbackMimeType(uri);
    return {
      uri,
      name: `report-${timestamp}.${fallback.extension}`,
      type: fallback.type,
      width: options.originalWidth,
      height: options.originalHeight,
      capturedAt,
    };
  }
}
