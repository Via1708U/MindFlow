/**
 * 心情打卡组件（F2 / E1）——逐字对齐设计参考截图②与 layouts/home 文案常量表。
 * 受控组件：value 由外部（HomePage/T3 验证页）持有，点选后回调 onChange，
 * 存储由外部调用 moodStorage.save（组件不直接写 localStorage，便于测试）。
 * 陪伴区：选中后在下方给出对应的柔和回应，低落时引导使用倾诉入口。
 */
import type { ReactNode } from 'react';
import type { Mood } from '../lib/moodStorage';

interface MoodOption {
  key: Mood;
  icon: string;
  label: string;
}

/** 顺序即截图顺序，文案/图标逐字一致 */
export const MOOD_OPTIONS: readonly MoodOption[] = [
  { key: 'great', icon: '☀️', label: '很不错' },
  { key: 'okay', icon: '🌱', label: '还可以' },
  { key: 'down', icon: '☁️', label: '有点低落' },
  { key: 'unhappy', icon: '🌧️', label: '不太开心' },
  { key: 'upset', icon: '🌪️', label: '有些烦乱' },
];

/** 每档心情对应的一句陪伴回应（不显示在回显里，回显仍为「已选择：{档位}」） */
const MOOD_VOICE: Record<Mood, ReactNode> = {
  great: '真好，今天的光是暖的。把这份轻松多留一会儿，不急着安排下一件事。',
  okay: '平平常常也很好。想说说的话，我就在下面听着。',
  down: (
    <>
      有点低落的时候，不用急着好起来。点下面的<span className="nowrap">「倾诉一下」</span>，我陪你坐一会儿。
    </>
  ),
  unhappy: (
    <>
      不太开心，就先让它待一会儿吧。愿意的话，点下面的<span className="nowrap">「倾诉一下」</span>，慢慢说给我听。
    </>
  ),
  upset: (
    <>
      心里乱乱的，一定很费神。点下面的<span className="nowrap">「倾诉一下」</span>，我们一件一件慢慢理。
    </>
  ),
};

const VOICE_IDLE = '选一个最接近此刻的就好，不用想太久。';

interface MoodCheckinProps {
  value: Mood | null;
  onChange: (mood: Mood) => void;
}

export default function MoodCheckin({ value, onChange }: MoodCheckinProps) {
  const selected = MOOD_OPTIONS.find((o) => o.key === value);

  return (
    <section className="mood-checkin" aria-label="心情打卡">
      <h2 className="mood-checkin__title">此刻的心情是？</h2>
      <div className="mood-checkin__options" role="radiogroup" aria-label="此刻的心情是？">
        {MOOD_OPTIONS.map((option) => {
          const active = option.key === value;
          return (
            <button
              key={option.key}
              type="button"
              role="radio"
              aria-checked={active}
              data-mood={option.key}
              className={`mood-option${active ? ' mood-option--active' : ''}`}
              onClick={() => onChange(option.key)}
            >
              <span className="mood-option__icon" aria-hidden="true">{option.icon}</span>
              <span className="mood-option__label">{option.label}</span>
            </button>
          );
        })}
      </div>
      <p className="mood-checkin__echo">
        {selected ? `已选择：${selected.label}` : '\u00a0'}
      </p>
      <p
        key={value ?? 'idle'}
        className={`mood-checkin__voice${value ? ' mood-checkin__voice--active' : ''}`}
        aria-live="polite"
      >
        <span className="mood-checkin__voice-text">
          {value ? MOOD_VOICE[value] : VOICE_IDLE}
        </span>
      </p>
    </section>
  );
}
