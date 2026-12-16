const DEVICE_ID_KEY = 'shopconn_device_id';

export interface DevicePayload {
  deviceId: string;
  deviceName: string;
  platform: 'ios' | 'android' | 'web';
}

export function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_KEY);
    if (existing) return existing;

    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `dev_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(DEVICE_ID_KEY, generated);
    return generated;
  } catch {
    return `dev_${Date.now()}`;
  }
}

export function getDeviceInfo(): DevicePayload {
  const deviceId = getOrCreateDeviceId();
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';

  let os = 'Desktop';
  let platform: DevicePayload['platform'] = 'web';
  if (/iPhone|iPad|iPod/i.test(ua)) {
    os = /iPad/i.test(ua) ? 'iPad' : 'iPhone';
    platform = 'ios';
  } else if (/Android/i.test(ua)) {
    os = 'Android';
    platform = 'android';
  } else if (/Mac OS X/i.test(ua)) {
    os = 'Mac';
  } else if (/Windows/i.test(ua)) {
    os = 'Windows';
  } else if (/Linux/i.test(ua)) {
    os = 'Linux';
  }

  let browser = 'Browser';
  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/Chrome\//i.test(ua)) browser = 'Chrome';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';
  else if (/Safari\//i.test(ua)) browser = 'Safari';

  return {
    deviceId,
    deviceName: `${os} • ${browser}`,
    platform,
  };
}
