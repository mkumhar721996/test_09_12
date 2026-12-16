import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { CatalogRepository } from './catalog.repository';
import { Component, Project } from './catalog.types';

@Injectable()
export class InMemoryCatalogRepository implements CatalogRepository {
  private readonly projectRows = new Map<string, Project>();
  private readonly componentRows = new Map<string, Component>();

  projects(): Project[] {
    return [...this.projectRows.values()].map((p) => ({ ...p }));
  }

  components(): Component[] {
    return [...this.componentRows.values()].map((c) => ({ ...c }));
  }

  findProject(id: string): Project | undefined {
    const row = this.projectRows.get(id);
    return row && { ...row };
  }

  findComponent(id: string): Component | undefined {
    const row = this.componentRows.get(id);
    return row && { ...row };
  }

  insertProject(name: string): Project {
    const project: Project = { id: randomUUID(), name, archived: false };
    this.projectRows.set(project.id, project);
    return { ...project };
  }

  insertComponent(projectId: string, name: string): Component {
    const component: Component = { id: randomUUID(), projectId, name, archived: false };
    this.componentRows.set(component.id, component);
    return { ...component };
  }

  saveProject(project: Project): void {
    this.projectRows.set(project.id, { ...project });
  }

  saveComponent(component: Component): void {
    this.componentRows.set(component.id, { ...component });
  }
}
