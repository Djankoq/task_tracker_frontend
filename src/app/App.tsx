import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { NotificationProvider } from '../contexts/NotificationProvider'
import { AuthProvider } from '../contexts/AuthProvider'
import { ProtectedRoute } from './ProtectedRoute'
import { Layout } from '../components/layout/Layout'
import { Home } from '../pages/Home/Home'
import { UsersList } from '../pages/Users/UsersList'
import { UserForm } from '../pages/Users/UserForm'
import { Projects } from '../pages/Projects/Projects'
import { ProjectForm } from '../pages/Projects/ProjectForm'
import { Tasks } from '../pages/Tasks/Tasks'
import { TaskForm } from '../pages/Tasks/TaskForm'
import { Reports } from '../pages/Reports/Reports'
import { PriorityReport } from '../pages/Reports/PriorityReport'
import { Login } from '../pages/Auth/Login'
import { Register } from '../pages/Auth/Register'
import { NotFound } from '../pages/NotFound/NotFound'
import { Loader } from '../components/ui'

const TaskDashboard = lazy(() => import('../pages/Reports/TaskDashboard'))

export function App() {
  return <BrowserRouter><NotificationProvider><AuthProvider>
    <Routes><Route element={<Layout />}>
      <Route path="login" element={<Login />} />
      <Route path="register" element={<Register />} />
      <Route path="connection" element={<Navigate to="/login" replace />} />
      <Route element={<ProtectedRoute />}>
        <Route index element={<Home />} />
        <Route path="projects" element={<Projects />} />
        <Route path="tasks" element={<Tasks />} />
        <Route path="tasks/new" element={<TaskForm />} />
        <Route path="tasks/:id/edit" element={<TaskForm />} />
        <Route element={<ProtectedRoute role="manager" />}>
          <Route path="reports" element={<Suspense fallback={<Loader />}><TaskDashboard /></Suspense>} />
          <Route path="reports/priorities" element={<PriorityReport />} />
          <Route path="reports/projects" element={<Reports />} />
        </Route>
        <Route element={<ProtectedRoute role="admin" />}>
          <Route path="users" element={<UsersList />} />
          <Route path="users/new" element={<UserForm />} />
          <Route path="users/:id/edit" element={<UserForm />} />
          <Route path="projects/new" element={<ProjectForm />} />
          <Route path="projects/:id/edit" element={<ProjectForm />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFound />} />
    </Route></Routes>
  </AuthProvider></NotificationProvider></BrowserRouter>
}
