import { appendVariant } from './variant';

export type DeployType = 'ota' | 'build';
export type Platform = 'ios' | 'android' | 'all';
export type ManualDeployType = DeployType | 'auto';

export type Fingerprints = {
  ios: string | null;
  android: string | null;
};

export type FingerprintCacheInput = {
  bucket: string;
  branch: string;
  variant: string;
};

type PublishedUpdate = {
  id?: string;
  group?: string;
  platform?: string;
};

export function getFingerprintCachePrefix(
  input: FingerprintCacheInput,
): string {
  const baseUri = `s3://${input.bucket}`;
  const branch = encodeURIComponent(input.branch);
  const variant = encodeURIComponent(input.variant);

  return `${baseUri}/fingerprints/${branch}/${variant}`;
}

export function getCriticalOtaIndexCachePath(input: {
  bucket: string;
  variant: string;
}): string {
  const baseUri = `s3://${input.bucket}`;
  const variant = encodeURIComponent(input.variant);

  return `${baseUri}/ota-critical-index/${variant}/index`;
}

export function compareFingerprints(
  previous: Fingerprints,
  current: Fingerprints,
): boolean {
  if (previous.ios == null || previous.android == null) {
    return true;
  }

  return previous.ios !== current.ios || previous.android !== current.android;
}

export function parseManualDeployType(value: string): ManualDeployType {
  if (value === 'auto' || value === 'ota' || value === 'build') {
    return value;
  }
  throw new Error(`Unsupported manual deploy type: ${value}`);
}

export function parsePlatform(value: string): Platform {
  if (value === 'ios' || value === 'android' || value === 'all') {
    return value;
  }

  throw new Error(`Unsupported platform: ${value}`);
}

export function parseDeployType(value: string): DeployType {
  if (value === 'ota' || value === 'build') {
    return value;
  }
  throw new Error(`Unsupported deploy type: ${value}`);
}

export function decideDeployType(
  manualType: ManualDeployType,
  fingerprintChanged: boolean,
): DeployType {
  if (manualType === 'ota') {
    return 'ota';
  }

  if (manualType === 'build') {
    return 'build';
  }

  return fingerprintChanged ? 'build' : 'ota';
}

export function getPreliminaryReleaseTag(
  version: string,
  deployType: DeployType,
  variant = 'production',
): string {
  return deployType === 'ota'
    ? 'ota-pending'
    : getNativeReleaseTag(version, variant, 'ios');
}

export function getFinalReleaseTag(input: {
  deployType: DeployType;
  variant: string;
  version: string;
  platform: Platform;
}): string {
  if (input.deployType === 'ota') {
    return 'ota-pending';
  }

  return getNativeReleaseTag(input.version, input.variant, input.platform);
}

function getNativeReleaseTag(
  version: string,
  variant: string,
  platform: Platform,
): string {
  const tag = appendVariant(version, variant);

  return `${releaseTagPrefix(platform)}${tag}`;
}

export function releaseTagPrefix(platform: Platform): string {
  return platform === 'android' ? 'android-' : '';
}

export function versionConstant(platform: Platform): string {
  return platform === 'android' ? 'ANDROID_VERSION' : 'IOS_VERSION';
}

function versionLine(platform: Platform): RegExp {
  return new RegExp(
    `^const ${versionConstant(platform)} = '(\\d+\\.\\d+\\.\\d+)';$`,
    'm',
  );
}

export function readAppVersion(
  appConfig: string,
  platform: Platform = 'ios',
): string {
  const version = versionLine(platform).exec(appConfig)?.[1];

  if (version == null) {
    throw new Error(
      `Could not find a line like \`const ${versionConstant(platform)} = '1.0.0';\` in app.config.ts`,
    );
  }

  return version;
}

export function replaceAppVersion(
  appConfig: string,
  platform: Exclude<Platform, 'all'>,
  version: string,
): string {
  readAppVersion(appConfig, platform);

  return appConfig.replace(
    versionLine(platform),
    `const ${versionConstant(platform)} = '${version}';`,
  );
}

export function parsePublishedUpdateJson(updateJson: string) {
  let updates: PublishedUpdate[] = [];

  try {
    // SAFETY: JSON.parse returns `any`; narrowing to `unknown` first forces
    // the Array.isArray check below before the value is used for anything.
    const parsed = JSON.parse(updateJson) as unknown;

    if (Array.isArray(parsed)) {
      // SAFETY: `eas update --json` emits an array of update records shaped
      // like PublishedUpdate; every field this module reads off an entry is
      // optional, so an unexpected element shape degrades to `undefined`
      // rather than throwing.
      updates = parsed as PublishedUpdate[];
    }
  } catch {
    return {
      iosUpdateId: '',
      androidUpdateId: '',
      updateGroupId: '',
    };
  }

  const iosUpdate = updates.find(update => update.platform === 'ios');
  const androidUpdate = updates.find(update => update.platform === 'android');

  return {
    iosUpdateId: iosUpdate?.id ?? '',
    androidUpdateId: androidUpdate?.id ?? '',
    updateGroupId: updates[0]?.group ?? '',
  };
}
