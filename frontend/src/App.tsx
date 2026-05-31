import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { HomePage } from './pages/Home';
import { VotingRoomPage } from './pages/VotingRoom';
import { BackgroundAnimation } from './shared/components/atoms/BackgroundAnimation';

export function App() {
  return (
    <BrowserRouter>
      <BackgroundAnimation/>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/room/:roomId" element={<VotingRoomPage />} />
      </Routes>
    </BrowserRouter>
  );
}
