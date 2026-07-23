import { useEffect, useState } from 'react';
import { getUsers } from '../api/client';
import { useSelectedUser } from '../context/UserContext';

export default function UserPicker() {
  const { selectedUserId, setSelectedUserId } = useSelectedUser();
  const [users, setUsers] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    getUsers()
      .then((data) => setUsers(data.users ?? []))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <div className="user-picker">
      <label className="toolbar-label" htmlFor="acting-user">
        Acting as
      </label>
      <select
        id="acting-user"
        className="user-picker-select"
        value={selectedUserId}
        onChange={(e) => setSelectedUserId(e.target.value)}
      >
        <option value="">Select user…</option>
        {users.map((user) => (
          <option key={user.id} value={user.id}>
            {user.name}
          </option>
        ))}
      </select>
      {error ? <p className="field-hint field-hint--error">{error}</p> : null}
    </div>
  );
}
