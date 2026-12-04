import { useState } from 'react';
import { apiClient } from '../../api/client';
import styles from './AuthPage.module.css';

export function AuthPage({ onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body = mode === 'login' ? { email, password } : { email, username, password };
      const data = await apiClient(endpoint, { method: 'POST', body });
      localStorage.setItem('ai_task_planner_token', data.access_token);
      localStorage.setItem('ai_task_planner_user', JSON.stringify(data.user));
      onAuthenticated(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className={styles.authPage}>
      <section className={styles.authCard}>
        <div className={styles.logo}>AI</div>
        <h1>{mode === 'login' ? 'Вхід до AI Task Planner' : 'Створити акаунт'}</h1>
        <p>{mode === 'login' ? 'Поверніться до ваших проєктів і дошок.' : 'Отримайте стартовий проєкт і основну дошку.'}</p>
        <div className={styles.tabs}>
          <button type="button" className={mode === 'login' ? styles.active : ''} onClick={() => setMode('login')}>Вхід</button>
          <button type="button" className={mode === 'register' ? styles.active : ''} onClick={() => setMode('register')}>Реєстрація</button>
        </div>
        <form onSubmit={submit}>
          {mode === 'register' && <label>Ім’я користувача<input value={username} onChange={(e) => setUsername(e.target.value)} required minLength={2} /></label>}
          <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
          <label>Пароль<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} /></label>
          {error && <div className={styles.error}>{error}</div>}
          <button type="submit" className={styles.submit} disabled={loading}>{loading ? 'Зачекайте...' : mode === 'login' ? 'Увійти' : 'Зареєструватися'}</button>
        </form>
      </section>
    </main>
  );
}
