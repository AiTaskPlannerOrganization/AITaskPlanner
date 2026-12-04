import { useState } from 'react';
import { apiClient } from '../../api/client';
import { Icon } from '../Icon/Icon';
import styles from './AuthPage.module.css';

export function AuthPage({ onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const switchMode = (next) => {
    setMode(next);
    setError('');
  };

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
      <div className={styles.aurora} aria-hidden="true">
        <span />
        <span />
        <span />
      </div>

      <section className={styles.pitch} aria-labelledby="auth-pitch-title">
        <div className={styles.brand}>
          <span className={styles.logo}>AI</span>
          AITaskPlanner
        </div>
        <h2 id="auth-pitch-title" className={styles.pitchTitle}>
          Від ідеї фічі до <span>готового плану</span> за хвилину
        </h2>
        <ul className={styles.features}>
          <li>
            <Icon name="sparkles" size={20} />
            <div>
              <strong>AI-декомпозиція</strong>
              <span>Опишіть фічу — отримайте підзадачі з оцінками та критеріями готовності.</span>
            </div>
          </li>
          <li>
            <Icon name="board" size={20} />
            <div>
              <strong>Kanban-дошки</strong>
              <span>Перетягуйте задачі між статусами й групуйте їх за епіками.</span>
            </div>
          </li>
          <li>
            <Icon name="layers" size={20} />
            <div>
              <strong>Проєкти з контекстом</strong>
              <span>Стек проєкту враховується в кожній генерації плану.</span>
            </div>
          </li>
        </ul>
      </section>

      <section className={styles.authCard} aria-labelledby="auth-title">
        <h1 id="auth-title">{mode === 'login' ? 'Вхід до AI Task Planner' : 'Створити акаунт'}</h1>
        <p>{mode === 'login' ? 'Поверніться до ваших проєктів і дошок.' : 'Отримайте стартовий проєкт і основну дошку.'}</p>
        <div className={styles.tabs} data-mode={mode}>
          <button type="button" className={mode === 'login' ? styles.active : ''} aria-pressed={mode === 'login'} onClick={() => switchMode('login')}>Вхід</button>
          <button type="button" className={mode === 'register' ? styles.active : ''} aria-pressed={mode === 'register'} onClick={() => switchMode('register')}>Реєстрація</button>
        </div>
        <form onSubmit={submit}>
          {mode === 'register' && <label className={styles.reveal}>Ім’я користувача<input value={username} onChange={(e) => setUsername(e.target.value)} required minLength={2} autoComplete="username" /></label>}
          <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></label>
          <label>Пароль<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></label>
          {error && <div className={styles.error} role="alert">{error}</div>}
          <button type="submit" className={styles.submit} disabled={loading}>
            {loading ? <><span className={styles.spinner} /> Зачекайте...</> : <>{mode === 'login' ? 'Увійти' : 'Зареєструватися'} <Icon name="arrowRight" size={16} /></>}
          </button>
        </form>
      </section>
    </main>
  );
}
