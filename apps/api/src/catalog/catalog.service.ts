import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CATALOG_REPOSITORY, CatalogRepository } from './catalog.repository';
import {
  CatalogOption,
  Component,
  ComponentDetail,
  Project,
  ProjectWithComponents,
} from './catalog.types';

const MAX_NAME_LENGTH = 80;

const norm = (s: string) => s.trim().toLowerCase();

@Injectable()
export class CatalogService {
  constructor(@Inject(CATALOG_REPOSITORY) private readonly repo: CatalogRepository) {}

  listProjects(includeArchived: boolean): ProjectWithComponents[] {
    const components = this.repo.components();
    return this.repo
      .projects()
      .filter((p) => includeArchived || !p.archived)
      .map((p) => ({
        ...p,
        components: components.filter(
          (c) => c.projectId === p.id && (includeArchived || !c.archived),
        ),
      }));
  }

  addProject(name: string): Project {
    const clean = this.projectName(name);
    this.assertProjectNameFree(clean);
    return this.repo.insertProject(clean);
  }

  renameProject(id: string, name: string): Project {
    const project = this.requireProject(id);
    const clean = this.projectName(name);
    this.assertProjectNameFree(clean, id);
    project.name = clean;
    this.repo.saveProject(project);
    return project;
  }

  setProjectArchived(id: string, archived: boolean): Project {
    const project = this.requireProject(id);
    project.archived = archived;
    this.repo.saveProject(project);
    return project;
  }

  addComponent(projectId: string, name: string): Component {
    const project = this.projectForComponent(projectId);
    const clean = this.componentName(name);
    this.assertComponentNameFree(project, clean);
    return this.repo.insertComponent(project.id, clean);
  }

  updateComponent(id: string, patch: { name: string; projectId: string }): Component {
    const component = this.requireComponent(id);
    const project = this.projectForComponent(patch.projectId);
    const clean = this.componentName(patch.name);
    this.assertComponentNameFree(project, clean, id);
    component.name = clean;
    component.projectId = project.id;
    this.repo.saveComponent(component);
    return component;
  }

  /** Restoring a component also restores its archived project, as the design does. */
  setComponentArchived(id: string, archived: boolean): Component {
    const component = this.requireComponent(id);
    component.archived = archived;
    this.repo.saveComponent(component);
    if (!archived) {
      const project = this.repo.findProject(component.projectId);
      if (project?.archived) {
        project.archived = false;
        this.repo.saveProject(project);
      }
    }
    return component;
  }

  listActiveOptions(): CatalogOption[] {
    return this.listProjects(false)
      .filter((p) => p.components.length > 0)
      .map((p) => ({
        id: p.id,
        name: p.name,
        components: p.components.map((c) => ({ id: c.id, name: c.name })),
      }));
  }

  getComponent(id: string): ComponentDetail {
    const component = this.requireComponent(id);
    const project = this.requireProject(component.projectId);
    return { ...component, projectName: project.name };
  }

  private requireProject(id: string): Project {
    const project = this.repo.findProject(id);
    if (!project) throw new NotFoundException('Project not found');
    return project;
  }

  private requireComponent(id: string): Component {
    const component = this.repo.findComponent(id);
    if (!component) throw new NotFoundException('Component not found');
    return component;
  }

  private projectForComponent(projectId: string): Project {
    const project = projectId ? this.repo.findProject(projectId) : undefined;
    if (!project) {
      throw new BadRequestException({
        errors: { projectId: 'Choose a project. A component belongs to exactly one project.' },
      });
    }
    return project;
  }

  private cleanName(name: unknown, noun: string): string {
    const clean = typeof name === 'string' ? name.trim() : '';
    if (!clean) {
      throw new BadRequestException({ errors: { name: `${noun} name is required. Enter a name.` } });
    }
    if (clean.length > MAX_NAME_LENGTH) {
      throw new BadRequestException({
        errors: { name: `${noun} name must be ${MAX_NAME_LENGTH} characters or fewer.` },
      });
    }
    return clean;
  }

  private projectName(name: unknown): string {
    return this.cleanName(name, 'Project');
  }

  private componentName(name: unknown): string {
    return this.cleanName(name, 'Component');
  }

  private assertProjectNameFree(name: string, exceptId?: string): void {
    const taken = this.repo.projects().some((p) => p.id !== exceptId && norm(p.name) === norm(name));
    if (taken) {
      throw new ConflictException({
        errors: { name: `A project named “${name}” already exists. Choose a different name.` },
      });
    }
  }

  private assertComponentNameFree(project: Project, name: string, exceptId?: string): void {
    const taken = this.repo
      .components()
      .some((c) => c.projectId === project.id && c.id !== exceptId && norm(c.name) === norm(name));
    if (taken) {
      throw new ConflictException({
        errors: {
          name: `${project.name} already has a component named “${name}”. Use a different name, or put it in another project.`,
        },
      });
    }
  }
}
