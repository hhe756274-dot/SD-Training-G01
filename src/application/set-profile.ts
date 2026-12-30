import type { DataSource } from 'typeorm';
import { z } from 'zod';

import { getProfile, type ReferenceProfile } from '../config/nutrient-reference.ts';
import { UserProfileRepository } from '../infrastructure/repositories.ts';

const setProfileInput = z.object({
  profileId: z.string().trim().min(1, '缺少 profileId'),
});

export type SetProfileResult =
  | { ok: true; profile: ReferenceProfile }
  | { ok: false; reason: string };

/**
 * AC-4.1：设定参考值档案。
 * 只接受 config 里存在的档案键——不在库里存目标值，避免「配置改了但库里还是旧值」。
 */
export async function setProfile(
  deps: { dataSource: DataSource },
  input: unknown,
): Promise<SetProfileResult> {
  const parsed = setProfileInput.safeParse(input);
  if (!parsed.success) return { ok: false, reason: parsed.error.issues[0]?.message ?? '参数非法' };

  const profile = getProfile(parsed.data.profileId);
  if (!profile) return { ok: false, reason: '未知的参考值档案' };

  await new UserProfileRepository(deps.dataSource).saveProfileId(profile.id);
  return { ok: true, profile };
}
