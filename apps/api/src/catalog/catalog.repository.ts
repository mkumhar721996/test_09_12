import { Component, Project } from './catalog.types';

export const CATALOG_REPOSITORY = Symbol('CATALOG_REPOSITORY');

/** Storage port for the catalog; there is deliberately no delete operation. */
export interface CatalogRepository {
  projects(): Project[];
  components(): Component[];
  findProject(id: string): Project | undefined;
  findComponent(id: string): Component | undefined;
  insertProject(name: string): Project;
  insertComponent(projectId: string, name: string): Component;
  saveProject(project: Project): void;
  saveComponent(component: Component): void;
}
