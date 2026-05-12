# TaskFlow — Team Task Manager

A full-stack web application for managing projects, assigning tasks, and tracking team progress with role-based access control.

---

## Features

### Authentication
- Signup and Login with JWT-based authentication
- Passwords hashed with bcrypt (12 salt rounds)
- First registered user automatically becomes Admin
- Protected routes on both frontend and backend

### Role-Based Access Control
- **Admin** — Full access to all projects, tasks, and users
- **Member** — Access only to projects they are part of

### Project Management
- Create, edit, and delete projects
- Set project status (Active / On Hold / Completed)
- Set due dates and track progress
- Invite team members by email
- Remove members from a project
- Progress bar showing completed vs total tasks

### Task Management
- Create, edit, and delete tasks inside projects
- Assign tasks to project members
- Set priority levels — Low, Medium, High, Urgent
- Set task status — To Do, In Progress, Review, Done
- Due date tracking with overdue warnings
- Kanban board view and List view

### Dashboard
- Overview of total projects, tasks, and personal tasks
- Task status breakdown (To Do / In Progress / Review / Done)
- Overdue task count
- Recent tasks table with quick navigation

### Users Page (Admin only)
- View all registered users
- See roles and join dates

---

## Tech Stack

### Backend
| Technology | Purpose |
|---|---|
| Node.js | Runtime environment |
| Express.js | REST API framework |
| better-sqlite3 | SQLite database |
| bcryptjs | Password hashing |
| jsonwebtoken | JWT authentication |
| express-validator | Input validation |
| helmet | HTTP security headers |
| express-rate-limit | API rate limiting |
| cors | Cross-origin requests |
| dotenv | Environment variables |

### Frontend
| Technology | Purpose |
|---|---|
| React 18 | UI library |
| Vite | Build tool and dev server |
| React Router v6 | Client-side routing |
| Context API | Global auth state |
| Fetch API | HTTP requests |
| CSS Variables | Design system and theming |

### Database
| Table | Description |
|---|---|
| users | Stores user accounts and roles |
| projects | Stores project details and ownership |
| project_members | Maps users to projects with roles |
| tasks | Stores tasks linked to projects and assignees |

---

## Project Structure

```
Team_Task_Manager/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js          # SQLite setup and all DB functions
│   │   ├── middleware/
│   │   │   └── auth.js        # JWT auth + role guards
│   │   ├── routes/
│   │   │   ├── auth.js        # /api/auth
│   │   │   ├── projects.js    # /api/projects
│   │   │   ├── tasks.js       # /api/tasks
│   │   │   └── users.js       # /api/users + /api/dashboard
│   │   └── index.js           # Express app entry point
│   ├── data/
│   │   └── taskflow.db        # SQLite database file (auto-created)
│   ├── .env                   # Environment variables
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── client.js      # Fetch wrapper with JWT headers
│   │   ├── context/
│   │   │   └── AuthContext.jsx # Auth state and provider
│   │   ├── components/
│   │   │   └── Sidebar.jsx    # Navigation sidebar
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Signup.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Projects.jsx
│   │   │   ├── ProjectDetail.jsx
│   │   │   ├── Tasks.jsx
│   │   │   └── Users.jsx
│   │   ├── App.jsx            # Routes and layout
│   │   ├── main.jsx           # React entry point
│   │   └── index.css          # Global styles and design system
│   ├── index.html
│   └── vite.config.js
│
└── README.md
```

---

## API Endpoints

### Auth
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | /api/auth/signup | Public | Register new user |
| POST | /api/auth/login | Public | Login and get token |
| GET | /api/auth/me | Private | Get current user |

### Projects
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | /api/projects | Private | Get all accessible projects |
| POST | /api/projects | Private | Create new project |
| GET | /api/projects/:id | Member+ | Get project details |
| PUT | /api/projects/:id | Owner/Admin | Update project |
| DELETE | /api/projects/:id | Owner/Admin | Delete project |
| POST | /api/projects/:id/members | Owner/Admin | Add member by email |
| DELETE | /api/projects/:id/members/:userId | Owner/Admin | Remove member |

### Tasks
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | /api/tasks | Private | Get my tasks (all for admin) |
| GET | /api/tasks/project/:id | Member+ | Get tasks for a project |
| POST | /api/tasks/project/:id | Member+ | Create task in project |
| GET | /api/tasks/:id | Member+ | Get single task |
| PUT | /api/tasks/:id | Member+ | Update task |
| DELETE | /api/tasks/:id | Owner/Creator/Admin | Delete task |

### Users
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | /api/users | Admin only | Get all users |
| GET | /api/users/dashboard | Private | Get dashboard stats |

---

## Local Setup

### Prerequisites
- Node.js v18 or higher
- npm v9 or higher

### Installation

**1. Clone the repository**
```bash
git clone https://github.com/yourusername/team-task-manager.git
cd team-task-manager
```

**2. Setup Backend**
```bash
cd backend
npm install
```

Create a `.env` file in the `backend` folder:
```
PORT=5000
JWT_SECRET=your_secret_key_here
NODE_ENV=development
```

```bash
npm run dev
```

**3. Setup Frontend**
```bash
cd frontend
npm install
npm run dev
```

**4. Open in browser**
```
http://localhost:5173
```

### First Time Use
1. Go to `/signup` and create your first account — it will be **Admin** automatically
2. Open an incognito window, sign up a second account — it will be a **Member**
3. As Admin, create a project and add the Member via their email
4. Create tasks and assign them to members