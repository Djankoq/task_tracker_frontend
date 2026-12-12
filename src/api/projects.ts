import { apiClient } from './client'
import { crudService } from './crud'
import { collectPages } from './options'
import type { ListParams, PageResponse, Project, ProjectDraft, ProjectMember } from '../types'
export const projectSortFields = ['project_id', 'name', 'description'] as const
export interface ProjectListParams extends ListParams {
  sort_by?: typeof projectSortFields[number]; name?: string; member_id?: number; has_tasks?: boolean
  task_count_min?: number
  task_count_max?: number
}
export const projectsApi = {
  ...crudService<Project, ProjectDraft, ProjectDraft, ProjectListParams>('projects'),
  members(id: number, signal?: AbortSignal) {
    return collectPages(async (page) => {
      const { data } = await apiClient.get<PageResponse<ProjectMember>>('/projects/' + id + '/members', {
        params: { page, per_page: 100 }, signal,
      })
      return data
    }, signal)
  },
}
