import * as FileSystem from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';
import piexif from 'piexifjs';

export const CATEGORY_ALL = 'All';
export const CATEGORY_FILE = 'File';
export const CATEGORY_CAMERA = 'Camera';
export const CATEGORY_LOCATION = 'Location';
export const CATEGORY_DATE_TIME = 'Date & Time';
export const CATEGORY_TECHNICAL = 'Technical';

export interface PhotoAuthenticityAssessment {
  status: 'LIKELY_CAMERA' | 'LIKELY_EDITED' | 'POSSIBLE_AI' | 'INCONCLUSIVE';
  title: string;
  message: string;
}

const getDocDir = (): string => {
  return (FileSystem as any).documentDirectory || (FileSystem as any).cacheDirectory || '';
};

export function fileSizeLabel(size: number): string {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(2)} KB`;
  if (size < 1024 * 1024 * 1024) return `${(size / (1024 * 1024)).toFixed(2)} MB`;
  return `${(size / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function buildMetadataJson(metadata: Record<string, string>): string {
  return JSON.stringify(metadata, null, 2);
}

export function buildMetadataText(metadata: Record<string, string>): string {
  return Object.entries(metadata)
    .map(([k, v]) => `${k}: ${v}`)
    .join('\n');
}

export function metadataCategoryForKey(key: string): string {
  const fileKeys = ['File Name', 'File Size', 'MIME Type', 'Path', 'URI', 'Format'];
  const cameraKeys = [
    'Camera Make', 'Camera Model', 'Lens Make', 'Lens Model', 'Lens Specification',
    'Aperture', 'Aperture Value', 'Exposure Time', 'Shutter Speed Value', 'Exposure Program',
    'Exposure Mode', 'Exposure Bias', 'ISO Speed', 'Photographic Sensitivity',
    'Focal Length', 'Focal Length (35mm)', 'Flash', 'White Balance', 'Metering Mode'
  ];
  const locationKeys = [
    'GPS Latitude', 'GPS Longitude', 'GPS Altitude', 'GPS Altitude Ref',
    'GPS Timestamp', 'GPS Datestamp', 'GPS Processing Method', 'GPS Speed', 'GPS Track'
  ];
  const dateTimeKeys = [
    'Date/Time', 'Date/Time Original', 'Date/Time Digitized', 'Offset Time',
    'Offset Time Original', 'Subsec Time', 'Subsec Time Original'
  ];

  if (fileKeys.includes(key)) return CATEGORY_FILE;
  if (cameraKeys.some(k => key.includes(k))) return CATEGORY_CAMERA;
  if (locationKeys.some(k => key.includes(k))) return CATEGORY_LOCATION;
  if (dateTimeKeys.some(k => key.includes(k))) return CATEGORY_DATE_TIME;
  return CATEGORY_TECHNICAL;
}

export function isGpsRelatedKey(key: string): boolean {
  return metadataCategoryForKey(key) === CATEGORY_LOCATION;
}

export function isSensitiveKey(key: string): boolean {
  const cat = metadataCategoryForKey(key);
  return cat === CATEGORY_LOCATION || cat === CATEGORY_CAMERA || cat === CATEGORY_DATE_TIME;
}

export function assessPhotoAuthenticity(
  metadata: Record<string, string>,
  mimeType?: string | null
): PhotoAuthenticityAssessment {
  if (Object.keys(metadata).length === 0) {
    return {
      status: 'INCONCLUSIVE',
      title: 'Unable to Infer Authenticity',
      message: 'No metadata markers were found in this image file.',
    };
  }

  const flattened = Object.entries(metadata)
    .map(([k, v]) => `${k}:${v}`)
    .join('\n')
    .toLowerCase();
  const software = (metadata['Software'] || '').toLowerCase();

  const aiKeywords = [
    'midjourney', 'stable diffusion', 'stablediffusion', 'dall-e', 'dalle',
    'firefly', 'comfyui', 'automatic1111', 'invokeai', 'fooocus', 'leonardo', 'flux'
  ];
  const editKeywords = [
    'photoshop', 'lightroom', 'snapseed', 'gimp', 'canva', 'picsart', 'facetune',
    'vsco', 'afterlight', 'pixelmator', 'paintshop', 'affinity photo'
  ];
  const promptMarkers = ['prompt', 'negative prompt', 'sampler', 'seed', 'workflow', 'model hash'];

  let aiScore = aiKeywords.filter(k => flattened.includes(k)).length;
  let editedScore = editKeywords.filter(k => flattened.includes(k)).length;

  if (promptMarkers.some(m => flattened.includes(m))) aiScore += 2;
  if (software.includes('generated') || software.includes('synth')) aiScore += 1;
  if (software.includes('edit') || software.includes('retouch')) editedScore += 1;

  const cameraSignalKeys = [
    'Camera Make', 'Camera Model', 'Lens Model', 'Focal Length', 'ISO Speed', 'Aperture',
    'Exposure Time', 'White Balance', 'Flash', 'Date/Time Original'
  ];
  const cameraSignals = cameraSignalKeys.filter(key => Boolean(metadata[key])).length;

  if (mimeType?.toLowerCase().includes('heic') || mimeType?.toLowerCase().includes('heif')) {
    editedScore += 1;
  }

  if (aiScore >= 2) {
    return {
      status: 'POSSIBLE_AI',
      title: 'Possible AI Generated',
      message: 'Image metadata contains markers often created by generative AI tools or prompts.',
    };
  }

  if (editedScore >= 2) {
    return {
      status: 'LIKELY_EDITED',
      title: 'Likely Edited',
      message: 'Image headers indicate post-processing or export software modifications.',
    };
  }

  if (cameraSignals >= 4) {
    return {
      status: 'LIKELY_CAMERA',
      title: 'Likely Camera Original',
      message: 'Rich, untouched camera hardware tags and lens parameters detected.',
    };
  }

  return {
    status: 'INCONCLUSIVE',
    title: 'Inconclusive Signal',
    message: 'Limited metadata present. The photo could be a screenshot, web download, or social download.',
  };
}

export async function extractExifFromUri(
  uri: string,
  fileName?: string,
  fileSize?: number
): Promise<Record<string, string>> {
  const metadata: Record<string, string> = {};

  if (fileName) metadata['File Name'] = fileName;
  if (fileSize) metadata['File Size'] = fileSizeLabel(fileSize);

  try {
    const fileInfo = await FileSystem.getInfoAsync(uri);
    if (fileInfo.exists && (fileInfo as any).size) {
      metadata['File Size'] = fileSizeLabel((fileInfo as any).size);
    }

    const base64 = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    const dataUrl = `data:image/jpeg;base64,${base64}`;
    
    try {
      const exifObj = piexif.load(dataUrl);

      if (exifObj['0th']) {
        const zero = exifObj['0th'];
        if (zero[piexif.ImageIFD.Make]) metadata['Camera Make'] = String(zero[piexif.ImageIFD.Make]).trim();
        if (zero[piexif.ImageIFD.Model]) metadata['Camera Model'] = String(zero[piexif.ImageIFD.Model]).trim();
        if (zero[piexif.ImageIFD.Software]) metadata['Software'] = String(zero[piexif.ImageIFD.Software]).trim();
        if (zero[piexif.ImageIFD.Orientation]) metadata['Orientation'] = String(zero[piexif.ImageIFD.Orientation]);
        if (zero[piexif.ImageIFD.XResolution]) metadata['X Resolution'] = `${zero[piexif.ImageIFD.XResolution][0]}/${zero[piexif.ImageIFD.XResolution][1]}`;
        if (zero[piexif.ImageIFD.YResolution]) metadata['Y Resolution'] = `${zero[piexif.ImageIFD.YResolution][0]}/${zero[piexif.ImageIFD.YResolution][1]}`;
        if (zero[piexif.ImageIFD.DateTime]) metadata['Date/Time'] = String(zero[piexif.ImageIFD.DateTime]);
      }

      if (exifObj['Exif']) {
        const exif = exifObj['Exif'];
        if (exif[piexif.ExifIFD.ExposureTime]) {
          const t = exif[piexif.ExifIFD.ExposureTime];
          metadata['Exposure Time'] = Array.isArray(t) ? `${t[0]}/${t[1]}s` : `${t}s`;
        }
        if (exif[piexif.ExifIFD.FNumber]) {
          const fn = exif[piexif.ExifIFD.FNumber];
          const val = Array.isArray(fn) ? (fn[0] / fn[1]).toFixed(1) : fn;
          metadata['Aperture'] = `f/${val}`;
        }
        if (exif[piexif.ExifIFD.ISOSpeedRatings]) metadata['ISO Speed'] = String(exif[piexif.ExifIFD.ISOSpeedRatings]);
        if (exif[piexif.ExifIFD.DateTimeOriginal]) metadata['Date/Time Original'] = String(exif[piexif.ExifIFD.DateTimeOriginal]);
        if (exif[piexif.ExifIFD.DateTimeDigitized]) metadata['Date/Time Digitized'] = String(exif[piexif.ExifIFD.DateTimeDigitized]);
        if (exif[piexif.ExifIFD.FocalLength]) {
          const fl = exif[piexif.ExifIFD.FocalLength];
          const val = Array.isArray(fl) ? (fl[0] / fl[1]).toFixed(1) : fl;
          metadata['Focal Length'] = `${val}mm`;
        }
        if (exif[piexif.ExifIFD.LensMake]) metadata['Lens Make'] = String(exif[piexif.ExifIFD.LensMake]);
        if (exif[piexif.ExifIFD.LensModel]) metadata['Lens Model'] = String(exif[piexif.ExifIFD.LensModel]);
        if (exif[piexif.ExifIFD.UserComment]) metadata['User Comment'] = String(exif[piexif.ExifIFD.UserComment]);
      }

      if (exifObj['GPS']) {
        const gps = exifObj['GPS'];
        if (gps[piexif.GPSIFD.GPSLatitude] && gps[piexif.GPSIFD.GPSLatitudeRef]) {
          const lat = gps[piexif.GPSIFD.GPSLatitude];
          const deg = lat[0][0] / lat[0][1];
          const min = lat[1][0] / lat[1][1];
          const sec = lat[2][0] / lat[2][1];
          const dec = deg + min / 60 + sec / 3600;
          const ref = gps[piexif.GPSIFD.GPSLatitudeRef];
          metadata['GPS Latitude'] = `${(ref === 'S' ? -dec : dec).toFixed(6)}° (${ref})`;
        }
        if (gps[piexif.GPSIFD.GPSLongitude] && gps[piexif.GPSIFD.GPSLongitudeRef]) {
          const lon = gps[piexif.GPSIFD.GPSLongitude];
          const deg = lon[0][0] / lon[0][1];
          const min = lon[1][0] / lon[1][1];
          const sec = lon[2][0] / lon[2][1];
          const dec = deg + min / 60 + sec / 3600;
          const ref = gps[piexif.GPSIFD.GPSLongitudeRef];
          metadata['GPS Longitude'] = `${(ref === 'W' ? -dec : dec).toFixed(6)}° (${ref})`;
        }
        if (gps[piexif.GPSIFD.GPSAltitude]) {
          const alt = gps[piexif.GPSIFD.GPSAltitude];
          const val = Array.isArray(alt) ? (alt[0] / alt[1]).toFixed(1) : alt;
          metadata['GPS Altitude'] = `${val} m`;
        }
        if (gps[piexif.GPSIFD.GPSDateStamp]) metadata['GPS Datestamp'] = String(gps[piexif.GPSIFD.GPSDateStamp]);
      }
    } catch (_exifErr) {
      // Non-JPEG or missing EXIF block
    }
  } catch (err: any) {
    metadata['Error'] = `Could not extract metadata: ${err.message}`;
  }

  return metadata;
}

export async function stripExifAndSave(sourceUri: string): Promise<string> {
  try {
    const manipulated = await ImageManipulator.manipulateAsync(
      sourceUri,
      [],
      { compress: 1.0, format: ImageManipulator.SaveFormat.JPEG }
    );

    const base64 = await FileSystem.readAsStringAsync(manipulated.uri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    const dataUrl = `data:image/jpeg;base64,${base64}`;
    const cleanDataUrl = piexif.remove(dataUrl);

    const cleanBase64 = cleanDataUrl.replace(/^data:image\/jpeg;base64,/, '');
    const cleanFileName = `sanitized_${Date.now()}.jpg`;
    const cleanFileUri = `${getDocDir()}${cleanFileName}`;

    await FileSystem.writeAsStringAsync(cleanFileUri, cleanBase64, {
      encoding: FileSystem.EncodingType.Base64,
    });

    return cleanFileUri;
  } catch (error) {
    const manipulated = await ImageManipulator.manipulateAsync(
      sourceUri,
      [],
      { compress: 0.98, format: ImageManipulator.SaveFormat.JPEG }
    );
    return manipulated.uri;
  }
}
