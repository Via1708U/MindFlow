/**
 * 应用根组件与路由（proposal F1/F3/F4/F5）。
 * T4：首页与场景选择页已实现；聊天页仍为占位，T5 接入。
 */
import { Routes, Route, Navigate } from 'react-router-dom';
import HomePage from './pages/HomePage';
import ScenarioPage from './pages/ScenarioPage';
import ChatPage from './pages/ChatPage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/scenarios" element={<ScenarioPage />} />
      <Route path="/chat/:scenarioId" element={<ChatPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
