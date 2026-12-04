import { useCallback, useEffect, useState } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { apiClient } from '../../api/client';
import styles from './Home.module.css';

const COLUMNS = [
  { id: 'TODO', title: 'К виконанню' },
  { id: 'IN_PROGRESS', title: 'В роботі' },
  { id: 'REVIEW', title: 'Ревью' },
  { id: 'DONE', title: 'Готово' },
];

const CATEGORY_CLASS = {
  Backend: 'backend', Frontend: 'frontend', Database: 'database', Testing: 'testing', DevOps: 'devops',
};

function makeDodIds(items) {
  return items.map((item, index) => ({
    id: item.id || `dod-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`,
    text: item.text || '',
    completed: Boolean(item.completed),
  }));
}

export function Home() {
  useDocumentTitle('AI Task Planner');

  const [context, setContext] = useState('');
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
  const [projects, setProjects] = useState([]);
  const [activeProjectId, setActiveProjectId] = useState(null);
  const [activeBoardId, setActiveBoardId] = useState(null);

  const NO_EPIC_ID = '__NO_EPIC__';
  const orphanTasks = tasks.filter((task) => !task.epic || task.epic === null);

  const loadProjects = useCallback(async () => {
    try {
      const data = await apiClient('/api/projects');
      setProjects(data);
      if (data.length > 0) {
        setActiveProjectId((current) => current ?? data[0].id);
        setContext((current) => current || data[0].tech_context || '');
        setActiveBoardId((current) => current ?? data[0].boards?.[0]?.id ?? null);
      }
    } catch (err) {
      setError(err.message);
    }
  }, []);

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
        if (data.length > 0) {
          setActiveProjectId((current) => current ?? data[0].id);
          setContext((current) => current || data[0].tech_context || '');
          setActiveBoardId((current) => current ?? data[0].boards?.[0]?.id ?? null);
        }
      })
      .catch((err) => setError(err.message));
    return () => { ignore = true; };
  }, []);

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

  const deleteProject = async () => {
    if (!activeProjectId) return;
    const project = projects.find((item) => item.id === activeProjectId);
    if (!project || !window.confirm(`Видалити проєкт «${project.name}» і всі його дошки?`)) return;
    try {
      await apiClient(`/api/projects/${activeProjectId}`, { method: 'DELETE' });
      const remaining = projects.filter((item) => item.id !== activeProjectId);
      setProjects(remaining);
      if (remaining[0]) selectProject(remaining[0]); else { setActiveProjectId(null); setActiveBoardId(null); setContext(''); }
    } catch (err) {
      setError(err.message);
    }
  };

  const activeProject = projects.find((project) => project.id === activeProjectId);

  const selectProject = (project) => {
    setActiveProjectId(project.id);
    setContext(project.tech_context || '');
    setActiveBoardId(project.boards?.[0]?.id || null);
  };

  const createProject = async () => {
    const name = window.prompt('Назва нового проєкту');
    if (!name?.trim()) return;
    try {
      const project = await apiClient('/api/projects', { method: 'POST', body: { name: name.trim(), description: '', tech_context: '' } });
      setProjects((current) => [project, ...current]);
      selectProject(project);
    } catch (err) {
      setError(err.message);
    }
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
            <div ref={provided.innerRef} {...provided.droppableProps} className={`${styles.column} ${snapshot.isDraggingOver ? styles.columnActive : ''}`}>
              <div className={styles.columnHeader}><h3>{column.title}</h3><span>{columnTasks.length}</span></div>
              <div className={styles.columnCards}>{columnTasks.map((task, index) => {
                const completed = task.definition_of_done.filter((item) => item.completed).length;
                return (
                  <Draggable draggableId={String(task.id)} index={index} key={task.id}>{(dragProvided, dragSnapshot) => (
                    <article ref={dragProvided.innerRef} {...dragProvided.draggableProps} {...dragProvided.dragHandleProps}
                      className={`${styles.card} ${dragSnapshot.isDragging ? styles.cardDragging : ''}`} onClick={() => setSelectedTask(task)}>
                      {task.epic && <span className={styles.epicBadge} style={{ backgroundColor: `${task.epic.color}22`, color: task.epic.color, borderColor: `${task.epic.color}55` }}>{task.epic.title}</span>}
                      <span className={`${styles.category} ${styles[CATEGORY_CLASS[task.category]] || ''}`}>{task.category}</span>
                      <h4>{task.title}</h4>
                      <div className={styles.cardMeta}><span>{task.estimated_hours} ч</span><span>DoD: {completed}/{task.definition_of_done.length}</span></div>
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

  return (
    <div className={styles.container}>
      <section className={styles.workspacePanel}>
        <label>Проєкт
          <select value={activeProjectId || ''} onChange={(event) => {
            const project = projects.find((item) => item.id === Number(event.target.value));
            if (project) selectProject(project);
          }}>
            {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
          </select>
        </label>
        <div className={styles.projectActions}>
          <button type="button" className={styles.secondaryButton} onClick={createProject}>+ Новий проєкт</button>
          {activeProjectId && <button type="button" className={styles.projectDelete} onClick={deleteProject}>Видалити проєкт</button>}
        </div>
        <div className={styles.boardTabs}>
          {(activeProject?.boards || []).map((board) => (
            <div className={styles.boardTabWrap} key={board.id}>
              <button type="button" className={activeBoardId === board.id ? styles.boardTabActive : styles.boardTab} onClick={() => setActiveBoardId(board.id)}>{board.name}</button>
              <button type="button" className={styles.boardEdit} onClick={() => renameBoard(board)} title="Перейменувати дошку">✎</button>
              <button type="button" className={styles.boardDelete} onClick={() => deleteBoard(board)} title="Видалити дошку">×</button>
            </div>
          ))}
          <button type="button" className={styles.boardTab} onClick={createBoard}>+ Нова дошка</button>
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
          <span className={styles.sectionEyebrow}>AI декомпозиція</span>
          <h1>Створити план задачі</h1>
        </div>
        <div className={styles.generatorRow}>
          <textarea
            value={feature}
            onChange={(event) => setFeature(event.target.value)}
            placeholder="Наприклад: Додати авторизацію через Google з role-based доступом…"
          />
          <button type="button" className={styles.primaryButton} onClick={generate} disabled={generating || !feature.trim()}>
            {generating ? <><span className={styles.spinner} /> Генеруємо...</> : 'Згенерувати план'}
          </button>
        </div>
        {error && <div className={styles.error}>{error}</div>}
      </section>

      <section className={styles.boardSection}>
        <div className={styles.boardHeader}><h2>Kanban-дошка</h2><span>{tasks.length} задач</span></div>
        <div className={styles.boardToolbar}>
          <div className={styles.epicFilters}>
            <button type="button" className={`${styles.epicChip} ${activeEpicId === null ? styles.epicChipActive : ''}`} onClick={() => setActiveEpicId(null)}>Все задачі</button>
            {orphanTasks.length > 0 && (
              <button type="button" className={`${styles.epicChip} ${activeEpicId === NO_EPIC_ID ? styles.epicChipActive : ''}`} onClick={() => setActiveEpicId(NO_EPIC_ID)}>
                Без эпіка ({orphanTasks.length})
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
        {loadingTasks ? <div className={styles.loading}>Завантаження задач...</div> : (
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
                  sections.push({ id: NO_EPIC_ID, title: 'Без эпіка / Общие задачи', color: '#94a3b8', task_count: orphanTasks.length });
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
                        <span><i style={{ backgroundColor: epic.color }} /><strong>{epic.title}</strong><small>{epicTasks.length} задач</small></span>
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
            <div className={styles.drawerMeta}><span>{selectedTask.status}</span><strong>{selectedTask.estimated_hours} год</strong></div>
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
