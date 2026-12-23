/**
 * Home 首页（F1/F2/F3）——文案逐字对齐 layouts/home 文案常量表。
 * 组装：积极文案+配图 / MoodCheckin（T3）/ 倾诉入口（跳转场景页）。
 */
import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import MoodCheckin from '../components/MoodCheckin';
import { loadToday, save, type Mood } from '../lib/moodStorage';

export default function HomePage() {
  const navigate = useNavigate();
  // 今日打卡回显：首次渲染读取 localStorage（E1/刷新回显）
  const [mood, setMood] = useState<Mood | null>(() => loadToday());

  const handleMoodChange = useCallback((next: Mood) => {
    setMood(next);      // 内存即时生效（改选即时，E1）
    save(next);         // 持久化今日记录，存储异常由 moodStorage 降级
  }, []);

  // 倾诉入口始终可用（E2）；防重复跳转（E3）用 state 锁，跳转后由路由卸载
  const [navigating, setNavigating] = useState(false);
  const handleVent = useCallback(() => {
    if (navigating) return;
    setNavigating(true);
    navigate('/scenarios');
  }, [navigate, navigating]);

  return (
    <main className="home">
      <section className="home__hero">
        <h1 className="home__greeting">Hi，今天也要好好生活。</h1>
        <img
          className="home__hero-image"
          src={`${import.meta.env.BASE_URL}assets/home-hero.jpg`}
          alt="阳光下的草地与花朵"
        />
        <p className="home__hero-main">不必事事完美，也别忘了照顾自己的感受。</p>
        <p className="home__hero-sub">给自己一点时间，听听内心的声音。</p>
      </section>

      <section className="companion" data-mood={mood ?? 'none'}>
        <MoodCheckin value={mood} onChange={handleMoodChange} />

        <section className="home__vent">
          <div className="home__vent-card">
            <p className="home__vent-title">想说说最近的心事吗？</p>
            <p className="home__vent-sub">这里有一个可以慢慢表达的空间。</p>
            <button
              type="button"
              className="home__vent-button"
              onClick={handleVent}
              disabled={navigating}
            >
              倾诉一下 →
            </button>
          </div>
          <p className="home__footer">每一种感受，都值得被认真对待。</p>
        </section>
      </section>
    </main>
  );
}
