import { UserProvider } from './context/UserContext';
import BoardPage from './pages/BoardPage';

export default function App() {
  return (
    <UserProvider>
      <BoardPage />
    </UserProvider>
  );
}
