# AI Task Planner

AI Task Planner — веб-застосунок для розробників, який допомагає швидко планувати роботу. Користувач вводить загальну задачу, наприклад «Додати авторизацію через Google», а AI розбиває її на підзадачі, формулює критерії готовності та дає приблизну оцінку часу. Отримані задачі можна переміщати між колонками Kanban-дошки, як у Jira. Проблема, яку вирішує проєкт: декомпозиція задач забирає багато часу і часто виконується неповно. Цільова аудиторія: розробники та невеликі команди, яким потрібен швидкий старт планування.

## Команда

| ПІБ | GitHub-нікнейм | Роль |
|---|---|---|
| _ПІБ_ | Nikita Schevchenko(https://github.com/NikitaSchevchenko) | **Тім Лід** |
| _ПІБ_ | Kseniia Umrykhina | Product Manager |
| _ПІБ_ | [TopazFX](https://github.com/TopazFX) | _роль_ |
| _ПІБ_ | [nnnsoor](https://github.com/nnnsoor) | _роль_ |
| _ПІБ_ | [pavlohavras73](https://github.com/pavlohavras73) | Frontend Developer |

> Склад команди погоджено з викладачем. Тім Лід має роль Admin у репозиторії.

## Стек

| Шар | Технологія | Обґрунтування |
|---|---|---|
| Фронтенд | React + Vite | швидкий старт і збірка, `dnd-kit` для Kanban |
| Стилі | CSS Modules | ізоляція стилів по компонентах, пряма сумісність зі Stylelint |
| Бекенд | Python 3.11+, FastAPI | запити до AI API виконуються на сервері, ключ не потрапляє в браузер |
| Лінтинг | ESLint, Stylelint | перевірка JS/JSX та CSS |

## Вимоги до середовища

- Node.js 20.19+ (LTS) або новіший
- npm 10+
- Python 3.11+

## Встановлення

```bash
# фронтенд
npm install

# бекенд
cd backend
python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env           # вписати AI_API_KEY
```

## Запуск

```bash
# термінал 1: бекенд (http://localhost:8000)
cd backend
uvicorn main:app --reload

# термінал 2: фронтенд (http://localhost:5173)
npm run dev
```

## Збірка

```bash
npm run build
npm run preview
```

## Лінтинг

```bash
npm run lint        # ESLint
npm run lint:css    # Stylelint
```

Команди збігаються зі скриптами в `package.json`:

```json
"scripts": {
  "dev": "vite",
  "build": "vite build",
  "preview": "vite preview",
  "lint": "eslint .",
  "lint:css": "stylelint \"src/**/*.css\""
}
```

## Документація

- [PRD](docs/PRD.md)
