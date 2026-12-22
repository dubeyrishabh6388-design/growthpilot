import type { Reel } from '@prisma/client';

// FR-SOC-01 / RULE-04, RULE-05. Only the delivery worker may initiate these calls.
export interface Provider {
  create(url: string, reel: Reel): Promise<string>;
  status(containerId: string): Promise<string>;
  publish(containerId: string): Promise<string>;
  permalink(id: string): Promise<string>;
}

function numericId(value: unknown): string {
  if (typeof value !== 'string' || !/^[0-9]+$/.test(value)) {
    throw new Error('Missing or invalid Instagram identifier');
  }
  return value;
}

// Unified Login uses the Facebook Graph host and a business integration
// system-user token. Never propagate provider bodies, signed URLs or headers.
export function metaFor(accountId:string|undefined,token:string|undefined):Provider {
async function graph(path: string, body?: Record<string, string>): Promise<Record<string, unknown>> {
  const version = process.env.REEL_GRAPH_VERSION || "v25.0";
  if(process.env.REEL_LIVE !== "true") throw Error("Dry run");
  if (!version || !/^v\d+\.\d+$/.test(version) || !token) {
    throw new Error('Instagram publishing is not configured');
  }
  try {
    const response = await fetch('https://graph.facebook.com/' + version + '/' + path, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) {
      await response.body?.cancel();
      throw new Error();
    }
    const data = await response.json();
    if (!data || typeof data !== 'object' || 'error' in data) throw new Error();
    return data as Record<string, unknown>;
  } catch {
    throw new Error('Instagram request failed or timed out');
  }
}

async function verifyAccount(id: string) {
  const account = await graph(id + '?fields=id,username');
  if (account.id !== id || typeof account.username !== 'string' ||
      account.username.toLowerCase() !== 'trycorane') {
    throw new Error('Instagram account does not match @trycorane');
  }
}

return {
  async create(url, reel) {
    const id = numericId(accountId);
    if (reel.dryRun || reel.target !== id || reel.approvedRevision !== reel.revision ||
        !reel.approvedBy || !['VIDEO', 'PHOTO'].includes(reel.kind) ||
        !url.startsWith('https://')) {
      throw new Error('Instagram delivery is not authorized');
    }
    await verifyAccount(id);
    const container = await graph(id + '/media', {
      caption: reel.caption,
      ...(reel.kind === 'VIDEO' ? { media_type: 'REELS', video_url: url } : { image_url: url }),
    });
    return numericId(container.id);
  },

  async status(containerId) {
    const data = await graph(numericId(containerId) + '?fields=status_code');
    if (typeof data.status_code !== 'string' ||
        !['FINISHED', 'PUBLISHED', 'IN_PROGRESS', 'ERROR', 'EXPIRED'].includes(data.status_code)) {
      throw new Error('Unknown Instagram container status');
    }
    return data.status_code;
  },

  async publish(containerId) {
    const id = numericId(accountId);
    await verifyAccount(id);
    const published = await graph(id + '/media_publish', { creation_id: numericId(containerId) });
    return numericId(published.id);
  },

  async permalink(id) {
    const media = await graph(numericId(id) + '?fields=id,permalink');
    if (media.id !== id || typeof media.permalink !== 'string' ||
        !/^https:\/\/(?:www\.)?instagram\.com\/(?:p|reel|tv)\/[\w-]+\/?$/.test(media.permalink)) {
      throw new Error('Instagram has not confirmed the published link');
    }
    return media.permalink;
  },
};
}
