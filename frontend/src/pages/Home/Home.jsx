import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { apiClient } from '../../api/client';
import { Icon } from '../../components/Icon/Icon';
import { initials, projectHue, techTags } from '../../features/projects/projectUtils';
import { withTransition } from '../../utils/withTransition';
import styles from './Home.module.css';

const COLUMNS = [
  { id: 'TODO', title: 'До виконання', color: 'var(--color-col-todo)' },
  { id: 'IN_PROGRESS', title: 'В роботі', color: 'var(--color-col-progress)' },
  { id: 'REVIEW', title: 'Рев’ю', color: 'var(--color-col-review)' },
  { id: 'DONE', title: 'Готово', color: 'var(--color-col-done)' },
];
const STATUS_TITLE = Object.fromEntries(COLUMNS.map((column) => [column.id, column.title]));

const CATEGORY_CLASS = {
  Backend: 'backend', Frontend: 'frontend', Database: 'database', Testing: 'testing', DevOps: 'devops',
};

/** Українська форма множини: 1 задача, 2 задачі, 5 задач. */
function plural(n, [one, few, many]) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

/** Поточна дошка, якщо вона є в проєкті, інакше — перша дошка проєкту. */
function pickBoard(project, current) {
  const ids = project?.boards?.map((board) => board.id) ?? [];
  return ids.includes(current) ? current : (ids[0] ?? null);
}

function makeDodIds(items) {
  return items.map((item, index) => ({
    id: item.id || `dod-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`,
    text: item.text || '',
    completed: Boolean(item.completed),
  }));
}

/** Робоча дошка проєкту: /projects/:projectId?board=:boardId */
export function Home({ projectId }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  // Проєкт зі сторінки проєктів (state) — шапка малюється одразу, ще до відповіді API.
  const initialProject = location.state?.project?.id === projectId ? location.state.project : null;

  const [context, setContext] = useState(() => initialProject?.tech_context || '');
  const [contextOpen, setContextOpen] = useState(true);
  const [contextSaving, setContextSaving] = useState(false);
  const [feature, setFeature] = useState('');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState([]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [savingPreview, setSavingPreview] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [selectedTask, setSelectedTask] = useState(null);
  const [epics, setEpics] = useState([]);
  const [activeEpicId, setActiveEpicId] = useState(null);
  const [viewMode, setViewMode] = useState('board');
  const [epicTitle, setEpicTitle] = useState('');
  const [collapsedEpics, setCollapsedEpics] = useState({});
  const [projects, setProjects] = useState(() => (initialProject ? [initialProject] : []));
  const [projectsLoaded, setProjectsLoaded] = useState(false);
  const [activeBoardId, setActiveBoardId] = useState(
    () => Number(searchParams.get('board')) || initialProject?.boards?.[0]?.id || null,
  );
  const activeProjectId = projectId;
  const activeProject = projects.find((project) => project.id === projectId);
  useDocumentTitle(activeProject?.name || 'Дошка');

  const NO_EPIC_ID = '__NO_EPIC__';
  const orphanTasks = tasks.filter((task) => !task.epic || task.epic === null);

  const loadProjects = useCallback(async () => {
    try {
      const data = await apiClient('/api/projects');
      setProjects(data);
      const project = data.find((item) => item.id === projectId);
      if (project) setActiveBoardId((current) => pickBoard(project, current));
    } catch (err) {
      setError(err.message);
    }
  }, [projectId]);

  const loadEpics = useCallback(async () => {
    if (!activeBoardId) return;
    try {
      setEpics(await apiClient(`/api/epics?board_id=${activeBoardId}`));
    } catch (err) {
      setError(err.message);
    }
  }, [activeBoardId]);

  const loadTasks = useCallback(async () => {
    if (!activeBoardId) return;
    setLoadingTasks(true);
    try {
      setTasks(await apiClient(`/api/tasks?board_id=${activeBoardId}`));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingTasks(false);
    }
  }, [activeBoardId]);

  useEffect(() => {
    let ignore = false;
    apiClient('/api/projects')
      .then((data) => {
        if (ignore) return;
        setProjects(data);
        const project = data.find((item) => item.id === projectId);
        if (project) {
          setContext((current) => current || project.tech_context || '');
          setActiveBoardId((current) => pickBoard(project, current));
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => {
        if (!ignore) setProjectsLoaded(true);
      });
    return () => { ignore = true; };
  }, [projectId]);

  // Активна дошка — в адресі (?board=), щоб посилання й оновлення сторінки відкривали ту саму дошку.
  useEffect(() => {
    if (!activeBoardId || searchParams.get('board') === String(activeBoardId)) return;
    setSearchParams({ board: String(activeBoardId) }, { replace: true, state: location.state });
  }, [activeBoardId, searchParams, setSearchParams, location.state]);

  useEffect(() => {
    if (!activeBoardId) return;
    let ignore = false;
    Promise.all([
      apiClient(`/api/tasks?board_id=${activeBoardId}`),
      apiClient(`/api/epics?board_id=${activeBoardId}`),
    ]).then(([taskData, epicData]) => {
      if (ignore) return;
      setTasks(taskData);
      setEpics(epicData);
    }).catch((err) => setError(err.message)).finally(() => {
      if (!ignore) setLoadingTasks(false);
    });
    return () => { ignore = true; };
  }, [activeBoardId]);

  const saveContext = async () => {
    setContextSaving(true);
    setError('');
    try {
      if (!activeProjectId) throw new Error('Спочатку виберіть проєкт');
      const data = await apiClient(`/api/projects/${activeProjectId}`, { method: 'PATCH', body: { tech_context: context } });
      setContext(data.tech_context);
      await loadProjects();
    } catch (err) {
      setError(err.message);
    } finally {
      setContextSaving(false);
    }
  };

  const generate = async () => {
    if (!feature.trim()) return;
    setGenerating(true);
    setError('');
    try {
      const data = await apiClient('/api/generate', {
        method: 'POST',
        body: { feature_description: feature, project_context: context, board_id: activeBoardId },
      });
      setEpicTitle(data.epic_title || 'New Feature');
      setPreview(data.tasks.map((task) => ({
        ...task,
        definition_of_done: makeDodIds(task.definition_of_done),
      })));
      setPreviewOpen(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const updatePreviewTask = (index, patch) => {
    setPreview((current) => current.map((task, taskIndex) => taskIndex === index ? { ...task, ...patch } : task));
  };

  const removePreviewTask = (index) => setPreview((current) => current.filter((_, taskIndex) => taskIndex !== index));

  const addPreviewToBoard = async () => {
    if (!preview.length) return;
    setSavingPreview(true);
    setError('');
    try {
      await apiClient('/api/tasks/bulk', { method: 'POST', body: { board_id: activeBoardId, epic_title: epicTitle, tasks: preview } });
      setPreviewOpen(false);
      setPreview([]);
      await loadTasks();
      await loadEpics();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingPreview(false);
    }
  };

  const onDragEnd = async ({ draggableId, destination }) => {
    if (!destination) return;
    const status = destination.droppableId.includes('--')
      ? destination.droppableId.split('--').at(-1)
      : destination.droppableId;
    const taskId = Number(draggableId);
    const previous = tasks;
    setTasks((current) => current.map((task) => task.id === taskId ? { ...task, status } : task));
    try {
      await apiClient(`/api/tasks/${taskId}`, { method: 'PATCH', body: { status } });
    } catch (err) {
      setTasks(previous);
      setError(err.message);
    }
  };

  const toggleDod = async (task, itemId) => {
    const definition = task.definition_of_done.map((item) => item.id === itemId ? { ...item, completed: !item.completed } : item);
    setSelectedTask({ ...task, definition_of_done: definition });
    setTasks((current) => current.map((item) => item.id === task.id ? { ...item, definition_of_done: definition } : item));
    try {
      await apiClient(`/api/tasks/${task.id}`, { method: 'PATCH', body: { definition_of_done: definition } });
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteTask = async () => {
    if (!selectedTask) return;
    try {
      await apiClient(`/api/tasks/${selectedTask.id}`, { method: 'DELETE' });
      setTasks((current) => current.filter((task) => task.id !== selectedTask.id));
      setSelectedTask(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteEpic = async (epic) => {
    if (!window.confirm(`Видалити епік «${epic.title}» і всі його задачі?`)) return;
    try {
      await apiClient(`/api/epics/${epic.id}`, { method: 'DELETE' });
      if (activeEpicId === epic.id) setActiveEpicId(null);
      await loadTasks();
      await loadEpics();
    } catch (err) {
      setError(err.message);
    }
  };

  const renameBoard = async (board) => {
    const name = window.prompt('Нова назва дошки', board.name);
    if (!name?.trim() || name.trim() === board.name) return;
    try {
      await apiClient(`/api/boards/${board.id}`, { method: 'PATCH', body: { name: name.trim() } });
      await loadProjects();
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteBoard = async (board) => {
    if (!window.confirm(`Видалити дошку «${board.name}» і всі її задачі?`)) return;
    try {
      await apiClient(`/api/boards/${board.id}`, { method: 'DELETE' });
      await loadProjects();
      const remaining = projects.find((project) => project.id === activeProjectId)?.boards?.filter((item) => item.id !== board.id);
      setActiveBoardId(remaining?.[0]?.id || null);
    } catch (err) {
      setError(err.message);
    }
  };

  const goToProjects = (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    withTransition(() => navigate('/'));
  };

  const createBoard = async () => {
    if (!activeProjectId) return;
    const name = window.prompt('Назва нової дошки');
    if (!name?.trim()) return;
    try {
      const board = await apiClient(`/api/projects/${activeProjectId}/boards`, { method: 'POST', body: { name: name.trim() } });
      await loadProjects();
      setActiveBoardId(board.id);
    } catch (err) {
      setError(err.message);
    }
  };

  const renderBoard = (visibleTasks, prefix = '') => (
    <div className={styles.board}>{COLUMNS.map((column) => {
      const columnTasks = visibleTasks.filter((task) => task.status === column.id);
      return (
        <Droppable droppableId={`${prefix}${prefix ? '--' : ''}${column.id}`} key={column.id}>
          {(provided, snapshot) => (
            <div ref={provided.innerRef} {...provided.droppableProps} style={{ '--col': column.color }} className={`${styles.column} ${snapshot.isDraggingOver ? styles.columnActive : ''}`}>
              <div className={styles.columnHeader}><h3><i aria-hidden="true" />{column.title}</h3><span>{columnTasks.length}</span></div>
              <div className={styles.columnCards}>{columnTasks.map((task, index) => {
                const completed = task.definition_of_done.filter((item) => item.completed).length;
                const total = task.definition_of_done.length;
                return (
                  <Draggable draggableId={String(task.id)} index={index} key={task.id}>{(dragProvided, dragSnapshot) => (
                    <article ref={dragProvided.innerRef} {...dragProvided.draggableProps} {...dragProvided.dragHandleProps}
                      className={`${styles.card} ${dragSnapshot.isDragging ? styles.cardDragging : ''}`} onClick={() => setSelectedTask(task)}>
                      {/* Візуал і анімації — на внутрішньому шарі: transform зовнішнього елемента належить dnd */}
                      <div className={styles.cardInner} style={{ '--epic': task.epic?.color || 'var(--color-slate-500)', '--i': index }}>
                        <div className={styles.cardTags}>
                          <span className={`${styles.category} ${styles[CATEGORY_CLASS[task.category]] || ''}`}>{task.category}</span>
                          {task.epic && <span className={styles.epicBadge} style={{ backgroundColor: `${task.epic.color}22`, color: task.epic.color, borderColor: `${task.epic.color}55` }}>{task.epic.title}</span>}
                        </div>
                        <h4>{task.title}</h4>
                        {total > 0 && (
                          <div className={styles.dodBar} aria-hidden="true">
                            <span style={{ inlineSize: `${Math.round((completed / total) * 100)}%` }} />
                          </div>
                        )}
                        <div className={styles.cardMeta}>
                          <span><Icon name="clock" size={13} /> {task.estimated_hours} год</span>
                          <span className={total > 0 && completed === total ? styles.dodComplete : undefined}>
                            <Icon name="check" size={13} /> {completed}/{total}
                          </span>
                        </div>
                      </div>
                    </article>
                  )}</Draggable>
                );
              })}{provided.placeholder}</div>
            </div>
          )}
        </Droppable>
      );
    })}</div>
  );

  if (!activeProject) {
    return (
      <div className={styles.container}>
        {projectsLoaded ? (
          <section className={styles.notFound}>
            <Icon name="folder" size={32} />
            <h1>Проєкт не знайдено</h1>
            <p>{error || 'Можливо, його видалили або посилання застаріло.'}</p>
            <Link to="/" className={styles.primaryButton}>
              <Icon name="back" size={16} /> До проєктів
            </Link>
          </section>
        ) : (
          <section className={`${styles.projectHeader} ${styles.headerSkeleton}`} aria-busy="true" aria-label="Завантаження проєкту">
            <span className={styles.skeletonLine} />
            <span className={styles.skeletonTitle} />
          </section>
        )}
      </div>
    );
  }

  const tags = techTags(activeProject.tech_context);

  return (
    <div className={styles.container}>
      <section
        className={styles.projectHeader}
        style={{ '--hue': projectHue(activeProject), viewTransitionName: `project-${projectId}` }}
      >
        <Link to="/" className={styles.backLink} onClick={goToProjects}>
          <Icon name="back" size={16} /> Усі проєкти
        </Link>
        <div className={styles.projectIdentity}>
          <span className={styles.projectMono} aria-hidden="true">{initials(activeProject.name)}</span>
          <div className={styles.projectText}>
            <span className={styles.sectionEyebrow}>Проєкт</span>
            <h1 className={styles.projectName}>{activeProject.name}</h1>
            {activeProject.description && <p className={styles.projectDescription}>{activeProject.description}</p>}
          </div>
          {tags.length > 0 && (
            <ul className={styles.techList} aria-label="Технології">
              {tags.map((tag) => <li key={tag}>{tag}</li>)}
            </ul>
          )}
        </div>
        <div className={styles.boardTabs} aria-label="Дошки проєкту">
          {(activeProject.boards || []).map((board) => (
            <div className={`${styles.boardTabWrap} ${activeBoardId === board.id ? styles.boardTabWrapActive : ''}`} key={board.id}>
              <button
                type="button"
                className={activeBoardId === board.id ? styles.boardTabActive : styles.boardTab}
                aria-pressed={activeBoardId === board.id}
                onClick={() => setActiveBoardId(board.id)}
              >
                <Icon name="board" size={14} /> {board.name}
              </button>
              <button type="button" className={styles.boardEdit} onClick={() => renameBoard(board)} aria-label={`Перейменувати дошку ${board.name}`}>
                <Icon name="edit" size={13} />
              </button>
              <button type="button" className={styles.boardDelete} onClick={() => deleteBoard(board)} aria-label={`Видалити дошку ${board.name}`}>
                <Icon name="close" size={13} />
              </button>
            </div>
          ))}
          <button type="button" className={styles.boardAdd} onClick={createBoard}>
            <Icon name="plus" size={14} /> Нова дошка
          </button>
        </div>
      </section>

      <section className={styles.contextPanel}>
        <button type="button" className={styles.contextToggle} onClick={() => setContextOpen((open) => !open)}>
          <span><strong>Контекст проєкту</strong><small>Стек і технічні обмеження для AI</small></span>
          <span>{contextOpen ? '−' : '+'}</span>
        </button>
        {contextOpen && (
          <div className={styles.contextBody}>
            <textarea value={context} onChange={(event) => setContext(event.target.value)} placeholder="FastAPI, SQLite, React, Docker…" />
            <button type="button" className={styles.secondaryButton} onClick={saveContext} disabled={contextSaving || !context.trim()}>
              {contextSaving ? 'Збереження...' : 'Зберегти контекст'}
            </button>
          </div>
        )}
      </section>

      <section className={styles.generator}>
        <div>
          <span className={styles.sectionEyebrow}><Icon name="sparkles" size={13} /> AI декомпозиція</span>
          <h2>Створити план задачі</h2>
        </div>
        <div className={styles.generatorRow}>
          <textarea
            value={feature}
            onChange={(event) => setFeature(event.target.value)}
            placeholder="Наприклад: Додати авторизацію через Google з role-based доступом…"
          />
          <button type="button" className={styles.primaryButton} onClick={generate} disabled={generating || !feature.trim()}>
            {generating ? <><span className={styles.spinner} /> Генеруємо...</> : <><Icon name="sparkles" size={16} /> Згенерувати план</>}
          </button>
        </div>
        {error && <div className={styles.error}>{error}</div>}
      </section>

      <section className={styles.boardSection}>
        <div className={styles.boardHeader}>
          <h2><Icon name="board" size={20} /> Kanban-дошка</h2>
          <span>{tasks.length} {plural(tasks.length, ['задача', 'задачі', 'задач'])}</span>
        </div>
        <div className={styles.boardToolbar}>
          <div className={styles.epicFilters}>
            <button type="button" className={`${styles.epicChip} ${activeEpicId === null ? styles.epicChipActive : ''}`} onClick={() => setActiveEpicId(null)}>Усі задачі</button>
            {orphanTasks.length > 0 && (
              <button type="button" className={`${styles.epicChip} ${activeEpicId === NO_EPIC_ID ? styles.epicChipActive : ''}`} onClick={() => setActiveEpicId(NO_EPIC_ID)}>
                Без епіка ({orphanTasks.length})
              </button>
            )}
            {epics.map((epic) => (
              <div className={`${styles.epicChipWrap} ${activeEpicId === epic.id ? styles.epicChipWrapActive : ''}`} key={epic.id}>
                <button type="button" className={styles.epicChipButton} onClick={() => setActiveEpicId(epic.id)}><span className={styles.epicDot} style={{ backgroundColor: epic.color }} />{epic.title} ({epic.task_count})</button>
                <button type="button" className={styles.epicDelete} onClick={() => deleteEpic(epic)} title="Видалити епік">×</button>
              </div>
            ))}
          </div>
          <div className={styles.viewToggle}>
            <button type="button" className={viewMode === 'board' ? styles.viewActive : ''} onClick={() => setViewMode('board')}>Загальна дошка</button>
            <button type="button" className={viewMode === 'swimlanes' ? styles.viewActive : ''} onClick={() => setViewMode('swimlanes')}>За задачами</button>
          </div>
        </div>
        {!activeBoardId ? (
          <div className={styles.emptyBoard}>
            <Icon name="board" size={28} />
            <p>У проєкті ще немає дошки.</p>
            <button type="button" className={styles.primaryButton} onClick={createBoard}>
              <Icon name="plus" size={16} /> Створити дошку
            </button>
          </div>
        ) : loadingTasks ? (
          <div className={styles.board} aria-busy="true" aria-label="Завантаження задач">
            {COLUMNS.map((column) => (
              <div className={`${styles.column} ${styles.skeletonColumn}`} key={column.id}>
                <span className={styles.skeletonLine} />
                <span className={styles.skeletonCard} />
                <span className={styles.skeletonCard} />
              </div>
            ))}
          </div>
        ) : (
          <DragDropContext onDragEnd={onDragEnd}>
            {viewMode === 'board' ? renderBoard(
              activeEpicId === null
                ? tasks
                : activeEpicId === NO_EPIC_ID
                  ? orphanTasks
                  : tasks.filter((task) => task.epic?.id === activeEpicId)
            ) : (
              <div className={styles.swimlanes}>{(() => {
                const epicSections = activeEpicId === null
                  ? epics
                  : activeEpicId === NO_EPIC_ID
                    ? []
                    : epics.filter((epic) => epic.id === activeEpicId);
                const sections = [...epicSections];
                if (orphanTasks.length > 0 && (activeEpicId === null || activeEpicId === NO_EPIC_ID)) {
                  sections.push({ id: NO_EPIC_ID, title: 'Без епіка / загальні задачі', color: '#94a3b8', task_count: orphanTasks.length });
                }
                return sections.map((epic) => {
                  const epicTasks = epic.id === NO_EPIC_ID
                    ? orphanTasks
                    : tasks.filter((task) => task.epic?.id === epic.id);
                  const done = epicTasks.filter((task) => task.status === 'DONE').length;
                  const progress = epicTasks.length ? Math.round(done / epicTasks.length * 100) : 0;
                  const collapsed = Boolean(collapsedEpics[epic.id]);
                  return (
                    <section className={styles.swimlane} key={epic.id}>
                      <button type="button" className={styles.swimlaneHeader} onClick={() => setCollapsedEpics((current) => ({ ...current, [epic.id]: !current[epic.id] }))}>
                        <span><i style={{ backgroundColor: epic.color }} /><strong>{epic.title}</strong><small>{epicTasks.length} {plural(epicTasks.length, ['задача', 'задачі', 'задач'])}</small></span>
                        <span>{collapsed ? '+' : '−'} · {progress}%</span>
                      </button>
                      {!collapsed && <><div className={styles.progressTrack}><span style={{ width: `${progress}%`, backgroundColor: epic.color }} /></div>{renderBoard(epicTasks, String(epic.id))}</>}
                    </section>
                  );
                });
              })()}</div>
            )}
          </DragDropContext>
        )}
      </section>

      {previewOpen && (
        <div className={styles.backdrop} onMouseDown={() => setPreviewOpen(false)}>
          <section className={`${styles.modal} ${styles.previewModal}`} role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
            <div className={styles.modalHeader}><div><span className={styles.sectionEyebrow}>Перевірка плану</span><h2>Підзадачі перед додаванням</h2><label className={styles.epicTitleField}>Епік <input value={epicTitle} onChange={(event) => setEpicTitle(event.target.value)} maxLength={80} /></label></div><button type="button" onClick={() => setPreviewOpen(false)}>×</button></div>
            <div className={styles.previewList}>
              {preview.map((task, index) => (
                <article className={styles.previewCard} key={index}>
                  <div className={styles.previewTop}>
                    <input value={task.title} onChange={(event) => updatePreviewTask(index, { title: event.target.value })} aria-label="Назва задачі" />
                    <button type="button" className={styles.removeButton} onClick={() => removePreviewTask(index)}>Видалити</button>
                  </div>
                  <div className={styles.previewFields}>
                    <select value={task.category} onChange={(event) => updatePreviewTask(index, { category: event.target.value })}>
                      {['Backend', 'Frontend', 'Database', 'Testing', 'DevOps'].map((category) => <option key={category}>{category}</option>)}
                    </select>
                    <label><input type="number" min="0.25" step="0.25" value={task.estimated_hours} onChange={(event) => updatePreviewTask(index, { estimated_hours: Number(event.target.value) })} /> год</label>
                  </div>
                  <textarea value={task.description} onChange={(event) => updatePreviewTask(index, { description: event.target.value })} />
                  <div className={styles.previewDod}>{task.definition_of_done.map((item, dodIndex) => (
                    <input key={item.id} value={item.text} onChange={(event) => updatePreviewTask(index, { definition_of_done: task.definition_of_done.map((dod, i) => i === dodIndex ? { ...dod, text: event.target.value } : dod) })} />
                  ))}</div>
                </article>
              ))}
            </div>
            <div className={styles.modalFooter}><button type="button" className={styles.secondaryButton} onClick={() => setPreviewOpen(false)}>Скасувати</button><button type="button" className={styles.primaryButton} onClick={addPreviewToBoard} disabled={savingPreview || !preview.length}>{savingPreview ? 'Додавання...' : 'Додати на дошку'}</button></div>
          </section>
        </div>
      )}

      {selectedTask && (
        <div className={styles.backdrop} onMouseDown={() => setSelectedTask(null)}>
          <aside className={styles.drawer} role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
            <div className={styles.modalHeader}><span className={`${styles.category} ${styles[CATEGORY_CLASS[selectedTask.category]] || ''}`}>{selectedTask.category}</span><button type="button" onClick={() => setSelectedTask(null)}>×</button></div>
            <h2>{selectedTask.title}</h2>
            <p className={styles.taskDescription}>{selectedTask.description}</p>
            <div className={styles.drawerMeta}><span>{STATUS_TITLE[selectedTask.status] || selectedTask.status}</span><strong>{selectedTask.estimated_hours} год</strong></div>
            <h3>Критерії готовності</h3>
            <div className={styles.dodList}>{selectedTask.definition_of_done.map((item) => (
              <label key={item.id}><input type="checkbox" checked={item.completed} onChange={() => toggleDod(selectedTask, item.id)} /><span>{item.text}</span></label>
            ))}</div>
            <button type="button" className={styles.dangerButton} onClick={deleteTask}>Видалити задачу</button>
          </aside>
        </div>
      )}
    </div>
  );
}

export default Home;
