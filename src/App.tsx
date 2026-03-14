import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import Create from './pages/Create';
import SurveyLanding from './pages/SurveyLanding';
import FormView from './pages/FormView';
import ChatView from './pages/ChatView';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/create" element={<Create />} />
        <Route path="/create/:surveyId" element={<Create />} />
        <Route path="/survey/:shareId" element={<SurveyLanding />} />
        <Route path="/survey/:shareId/form" element={<FormView />} />
        <Route path="/survey/:shareId/chat" element={<ChatView />} />
      </Routes>
    </BrowserRouter>
  );
}
