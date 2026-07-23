import { createContext, useContext, useMemo, useState } from 'react';

const UserContext = createContext(null);

export function UserProvider({ children }) {
  const [selectedUserId, setSelectedUserId] = useState('');

  const value = useMemo(
    () => ({ selectedUserId, setSelectedUserId }),
    [selectedUserId]
  );

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

export function useSelectedUser() {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useSelectedUser must be used within UserProvider');
  }
  return context;
}
