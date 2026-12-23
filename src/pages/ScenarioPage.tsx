/**
 * 场景选择页（F4）——4 场景清单来自 scenarioCatalog（T2），学业压力可用、其余禁用。
 * 灰显卡片不可点击跳转（O1/E4）；返回首页（E5，不清除会话上下文）。
 */
import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { SCENARIOS } from '../config/scenarioCatalog';

const SCENE_ICONS: Record<string, string> = {
  'academic-stress': '📚',
  relationships: '💬',
  rumination: '🔁',
  procrastination: '⏳',
};

export default function ScenarioPage() {
  const navigate = useNavigate();
  const [navigating, setNavigating] = useState(false);

  const handleBack = useCallback(() => {
    if (navigating) return;
    setNavigating(true);
    navigate('/');
  }, [navigate, navigating]);

  const handleSelect = useCallback(
    (id: string, available: boolean) => {
      if (!available || navigating) return;
      setNavigating(true);
      navigate(`/chat/${id}`);
    },
    [navigate, navigating],
  );

  return (
    <main className="scenario-page">
      <header className="scenario-page__header">
        <button type="button" className="scenario-page__back" onClick={handleBack}>
          ← 返回
        </button>
        <h1 className="scenario-page__title">想聊点什么？</h1>
      </header>

      {SCENARIOS.length === 0 ? (
        <p className="scenario-page__empty">暂无可用场景</p>
      ) : (
        <ul className="scenario-page__list">
          {SCENARIOS.map((scene) => (
            <li key={scene.id}>
              <button
                type="button"
                className={`scenario-card${scene.available ? '' : ' scenario-card--disabled'}`}
                disabled={!scene.available}
                aria-disabled={!scene.available}
                onClick={() => handleSelect(scene.id, scene.available)}
              >
                <span className="scenario-card__icon" aria-hidden="true">
                  {SCENE_ICONS[scene.id] ?? '🌿'}
                </span>
                <span className="scenario-card__body">
                  <span className="scenario-card__title">{scene.title}</span>
                  <span className="scenario-card__desc">{scene.description}</span>
                </span>
                <span className="scenario-card__status">
                  {scene.available ? '进入 →' : (scene.placeholderText ?? '即将开放')}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
