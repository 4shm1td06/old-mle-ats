// NotificationBell.js
import { useEffect, useState } from 'react';
import { useSupabase } from '../contexts/SupabaseContext';

const NotificationBell = () => {
  const { supabase, session } = useSupabase();
  const [notifications, setNotifications] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    if (!session) return;
    fetchNotifications();

    const channel = supabase
      .channel(`notifications-${session.user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${session.user.id}`,
        },
        payload => {
          setNotifications(prev => [payload.new, ...prev]);
        }
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [session]);

  const fetchNotifications = async () => {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: false })
      .limit(10);
    if (!error) setNotifications(data);
  };

  return (
    <div className="relative">
      <button onClick={() => setShowDropdown(!showDropdown)}>
        🔔
        {notifications.some(n => !n.is_read) && <span className="dot bg-red-500" />}
      </button>

      {showDropdown && (
        <div className="absolute right-0 mt-2 w-80 bg-white border rounded shadow-lg z-10">
          <ul>
            {notifications.length === 0 && <li className="p-4">No notifications</li>}
            {notifications.map(n => (
              <li key={n.id} className="p-4 border-b hover:bg-gray-100">
                <strong>{n.title}</strong>
                <p className="text-sm">{n.message}</p>
                <p className="text-xs text-gray-500">{new Date(n.created_at).toLocaleString()}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
