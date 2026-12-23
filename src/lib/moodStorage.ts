/**
 * 心情打卡的本地读写（O3 / F2 / E1）。
 * 设计依据：design §3/§5，key = "mindflow.mood"，结构 { date, mood }。
 * 降级：localStorage 不可用或数据异常时不抛错、不阻塞 UI（返回 null / 静默失败）。
 */

export type Mood = 'great' | 'okay' | 'down' | 'unhappy' | 'upset';

interface MoodRecord {
  date: string;
  mood: Mood;
}

const STORAGE_KEY = 'mindflow.mood';
const VALID_MOODS: readonly Mood[] = ['great', 'okay', 'down', 'unhappy', 'upset'];

/** 本地日期 YYYY-MM-DD（不用 UTC，避免跨时区错日） */
export function todayKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isMood(value: unknown): value is Mood {
  return typeof value === 'string' && (VALID_MOODS as readonly string[]).includes(value);
}

/** 读取今日心情记录；无记录 / 非今日 / 存储异常均返回 null */
export function loadToday(now: Date = new Date()): Mood | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      !('date' in parsed) ||
      !('mood' in parsed)
    ) {
      return null;
    }
    const record = parsed as Partial<MoodRecord>;
    if (record.date !== todayKey(now) || !isMood(record.mood)) return null;
    return record.mood;
  } catch {
    // localStorage 被禁用 / 隐私模式 / 数据损坏：降级为无记录，不阻塞界面
    return null;
  }
}

/** 保存今日心情；以最后一次点选为准（E1）；写入失败静默降级 */
export function save(mood: Mood, now: Date = new Date()): void {
  if (!isMood(mood)) return;
  try {
    const record: MoodRecord = { date: todayKey(now), mood };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
  } catch {
    // 存储不可用：本次选择在内存中仍生效（由组件 state 保证），不阻塞
  }
}
